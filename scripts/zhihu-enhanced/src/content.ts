import { getCardSelector, makeCardFilter } from "./cards"
import type { BlockedAuthor } from "./preferences"
import type { PageKind } from "./routes"
import { getExternalTarget } from "./urls"

const wrappedLinks = 'a[href*="link.zhihu.com/"]'
const hiddenAttribute = "data-zhihu-enhanced-hidden"

interface ContentOptions {
  kind: PageKind
  url: URL
  keywords: string[]
  authors: BlockedAuthor[]
}

export class ContentEnhancer {
  private root: HTMLElement | null = null
  private cardSelector?: string
  private filter?: ReturnType<typeof makeCardFilter>
  private readonly hidden = new Map<HTMLElement, HTMLElement>()
  private readonly rewritten = new Map<HTMLAnchorElement, { original: string; target: string }>()
  private readonly observer = new MutationObserver((records) => this.processChanges(records))
  private readonly rootObserver = new MutationObserver(() => {
    if (!this.root?.isConnected) this.refresh()
  })

  constructor(private onChange: (root: HTMLElement | null, matched: number) => void) {}

  start(options: ContentOptions) {
    this.setFilters(options)
    this.rootObserver.observe(document.body, { childList: true, subtree: true })
  }

  setFilters(options: ContentOptions) {
    this.cardSelector = getCardSelector(options.kind)
    this.filter = makeCardFilter(options.kind, options.url, options.keywords, options.authors)
    this.refresh()
  }

  stop() {
    this.observer.disconnect()
    this.rootObserver.disconnect()
    this.clear()
    this.root = null
    this.onChange(null, 0)
  }

  private clear() {
    for (const item of this.hidden.values()) item.removeAttribute(hiddenAttribute)
    this.hidden.clear()

    for (const [link, { original, target }] of this.rewritten) {
      if (link.getAttribute("href") === target) link.setAttribute("href", original)
    }
    this.rewritten.clear()
  }

  private getRoot() {
    return document.querySelector<HTMLElement>("main.App-main, main")
  }

  private refresh() {
    const root = this.getRoot()
    if (root !== this.root) {
      this.observer.disconnect()
      this.clear()
      this.root = root
      if (root) {
        this.observer.observe(root, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ["href", "content", "data-za-extra-module"],
          characterData: true,
        })
      }
    }
    if (root && this.cardSelector) {
      for (const card of root.querySelectorAll<HTMLElement>(this.cardSelector))
        this.updateCard(card)
    }
    if (root) {
      for (const link of root.querySelectorAll<HTMLAnchorElement>(wrappedLinks))
        this.updateLink(link)
    }
    this.prune()
    this.onChange(root, this.hidden.size)
  }

  private updateCard(card: HTMLElement) {
    const previous = this.hidden.get(card)
    const next = this.filter?.(card)
    if (previous === next) return

    previous?.removeAttribute(hiddenAttribute)
    if (next) {
      next.setAttribute(hiddenAttribute, "")
      this.hidden.set(card, next)
    } else {
      this.hidden.delete(card)
    }
  }

  private updateLink(link: HTMLAnchorElement) {
    const current = link.getAttribute("href")
    if (this.rewritten.get(link)?.target === current) return
    this.rewritten.delete(link)
    if (!current || link.closest(".TopstoryItem--advertCard, .ADLinkCardContainer, .MCNLinkCard"))
      return

    const target = getExternalTarget(current)
    if (target) {
      this.rewritten.set(link, { original: current, target })
      link.setAttribute("href", target)
    }
  }

  private prune() {
    for (const [card, item] of this.hidden) {
      if (!this.root?.contains(card)) {
        item.removeAttribute(hiddenAttribute)
        this.hidden.delete(card)
      }
    }
    for (const [link, { original, target }] of this.rewritten) {
      if (!this.root?.contains(link)) {
        if (link.getAttribute("href") === target) link.setAttribute("href", original)
        this.rewritten.delete(link)
      }
    }
  }

  private processChanges(records: MutationRecord[]) {
    const root = this.root
    if (!root?.isConnected) return

    const cards = new Set<HTMLElement>()
    const links = new Set<HTMLAnchorElement>()
    let touched = false
    let removed = false
    const collect = (element: Element, subtree: boolean) => {
      if (this.cardSelector) {
        const card = element.closest<HTMLElement>(this.cardSelector)
        if (card && root.contains(card)) cards.add(card)
        if (subtree) {
          for (const child of element.querySelectorAll<HTMLElement>(this.cardSelector)) {
            cards.add(child)
          }
        }
      }
      if (
        element instanceof HTMLAnchorElement &&
        (element.matches(wrappedLinks) || this.rewritten.has(element))
      ) {
        links.add(element)
      }
      if (subtree) {
        for (const link of element.querySelectorAll<HTMLAnchorElement>(wrappedLinks))
          links.add(link)
      }
    }

    for (const record of records) {
      if (!root.contains(record.target)) continue
      touched = true
      removed ||= record.removedNodes.length > 0
      const element = record.target instanceof Element ? record.target : record.target.parentElement
      if (element) collect(element, false)
      for (const node of record.addedNodes) {
        if (node instanceof Element && root.contains(node)) collect(node, true)
      }
    }
    if (!touched) return

    if (removed) this.prune()
    for (const card of cards) this.updateCard(card)
    for (const link of links) this.updateLink(link)
    this.onChange(root, this.hidden.size)
  }
}
