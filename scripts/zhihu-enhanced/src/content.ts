import { getCardSelector, makeCardFilter } from "./cards"
import type { BlockedAuthor } from "./preferences"
import { syncPublishedTime } from "./published-time"
import { removeReadingOutline, syncReadingOutline, type ReadingOutline } from "./reading-outline"
import type { PageKind } from "./routes"
import { zhihuSelectors } from "./site"
import { getExternalTarget } from "./urls"

const hiddenAttribute = "data-zhihu-enhanced-hidden"

interface ContentOptions {
  kind: PageKind
  url: URL
  keywords: string[]
  authors: BlockedAuthor[]
  wideLayout: boolean
}

export class ContentEnhancer {
  private root: HTMLElement | null = null
  private itemSelector?: string
  private filter?: ReturnType<typeof makeCardFilter>
  private showReadingDetails = false
  private readonly publishedTimes = new Map<HTMLElement, HTMLTimeElement>()
  private readonly outlines = new Map<HTMLElement, ReadingOutline>()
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
    const { kind, url, keywords, authors, wideLayout } = options
    const cards = getCardSelector(kind)
    this.showReadingDetails =
      wideLayout && (kind === "question" || kind === "answer" || kind === "article")
    this.itemSelector =
      this.showReadingDetails && kind === "article" ? zhihuSelectors.articleMain : cards
    this.filter = cards ? makeCardFilter(kind, url, keywords, authors) : undefined
    if (!this.showReadingDetails) this.clearReadingDetails()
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
    this.clearReadingDetails()

    for (const item of this.hidden.values()) item.removeAttribute(hiddenAttribute)
    this.hidden.clear()

    for (const [link, { original, target }] of this.rewritten) {
      if (link.getAttribute("href") === target) link.setAttribute("href", original)
    }
    this.rewritten.clear()
  }

  private clearReadingDetails() {
    for (const time of this.publishedTimes.values()) time.remove()
    this.publishedTimes.clear()
    for (const outline of this.outlines.values()) removeReadingOutline(outline)
    this.outlines.clear()
  }

  private getRoot() {
    return document.querySelector<HTMLElement>(zhihuSelectors.appRoot)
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
    if (root && this.itemSelector) {
      for (const item of root.querySelectorAll<HTMLElement>(this.itemSelector))
        this.updateItem(item)
    }
    if (root) {
      for (const link of root.querySelectorAll<HTMLAnchorElement>(zhihuSelectors.wrappedLink))
        this.updateLink(link)
    }
    this.prune()
    this.onChange(root, this.hidden.size)
  }

  private updateItem(item: HTMLElement) {
    if (this.showReadingDetails) {
      const time = syncPublishedTime(item, this.publishedTimes.get(item))
      if (time) {
        this.publishedTimes.set(item, time)
      } else {
        this.publishedTimes.delete(item)
      }
      const outline = syncReadingOutline(item, this.outlines.get(item))
      if (outline) {
        this.outlines.set(item, outline)
      } else {
        this.outlines.delete(item)
      }
    }

    const previous = this.hidden.get(item)
    const next = this.filter?.(item)
    if (previous === next) return

    previous?.removeAttribute(hiddenAttribute)
    if (next) {
      next.setAttribute(hiddenAttribute, "")
      this.hidden.set(item, next)
    } else {
      this.hidden.delete(item)
    }
  }

  private updateLink(link: HTMLAnchorElement) {
    const current = link.getAttribute("href")
    if (this.rewritten.get(link)?.target === current) return
    this.rewritten.delete(link)
    if (!current || link.closest(zhihuSelectors.nonContentLink)) return

    const target = getExternalTarget(current)
    if (target) {
      this.rewritten.set(link, { original: current, target })
      link.setAttribute("href", target)
    }
  }

  private prune() {
    for (const [item, outline] of this.outlines) {
      if (!this.root?.contains(item)) {
        removeReadingOutline(outline)
        this.outlines.delete(item)
      }
    }
    for (const [item, time] of this.publishedTimes) {
      if (!this.root?.contains(item)) {
        time.remove()
        this.publishedTimes.delete(item)
      }
    }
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

    const items = new Set<HTMLElement>()
    const links = new Set<HTMLAnchorElement>()
    let touched = false
    let removed = false
    const collect = (element: Element, subtree: boolean) => {
      if (this.itemSelector) {
        const item = element.closest<HTMLElement>(this.itemSelector)
        if (item && root.contains(item)) items.add(item)
        if (subtree) {
          for (const child of element.querySelectorAll<HTMLElement>(this.itemSelector)) {
            items.add(child)
          }
        }
      }
      if (
        element instanceof HTMLAnchorElement &&
        (element.matches(zhihuSelectors.wrappedLink) || this.rewritten.has(element))
      ) {
        links.add(element)
      }
      if (subtree) {
        for (const link of element.querySelectorAll<HTMLAnchorElement>(zhihuSelectors.wrappedLink))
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
    for (const item of items) this.updateItem(item)
    for (const link of links) this.updateLink(link)
    this.onChange(root, this.hidden.size)
  }
}
