import { resolveLink } from "./links"
import type { Preferences } from "./preferences"

interface Rewritten {
  original: string
  target: string
}

export function startEnhancer(readPreferences: () => Preferences) {
  const rewritten = new Map<HTMLAnchorElement, Rewritten>()
  let observer: MutationObserver | undefined
  let observing = false

  function processAnchor(anchor: HTMLAnchorElement) {
    const state = readPreferences()
    if (!state.enabled) return
    const current = anchor.getAttribute("href")
    if (!current) return

    const record = rewritten.get(anchor)
    if (record && record.target === current) return
    if (record) rewritten.delete(anchor)
    if (anchor.closest('[contenteditable="true"]')) return

    const next = resolveLink(current, document.baseURI, {
      unwrapRedirects: state.unwrapRedirects,
      cleanTracking: state.cleanTracking,
      pageOrigin: location.origin,
    })
    if (!next) return
    anchor.setAttribute("href", next)
    rewritten.set(anchor, { original: current, target: next })
  }

  function processTree(root: ParentNode) {
    if (root instanceof HTMLAnchorElement) processAnchor(root)
    for (const anchor of root.querySelectorAll<HTMLAnchorElement>("a[href]")) {
      processAnchor(anchor)
    }
  }

  function restoreAll() {
    for (const [anchor, record] of rewritten) {
      if (anchor.getAttribute("href") === record.target) {
        anchor.setAttribute("href", record.original)
      }
    }
    rewritten.clear()
  }

  function prune() {
    for (const anchor of rewritten.keys()) {
      if (!anchor.isConnected) rewritten.delete(anchor)
    }
  }

  function update() {
    const state = readPreferences()
    if (!state.enabled) {
      observer?.disconnect()
      observer = undefined
      observing = false
      restoreAll()
      return
    }

    if (!observing && document.documentElement) {
      observing = true
      observer = new MutationObserver((records) => {
        for (const record of records) {
          if (record.type === "attributes") {
            if (record.target instanceof HTMLAnchorElement) processAnchor(record.target)
            continue
          }
          for (const node of record.addedNodes) {
            if (node instanceof Element) processTree(node)
          }
        }
        prune()
      })
      observer.observe(document.documentElement, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["href"],
      })
    }

    restoreAll()
    processTree(document)
    prune()
  }

  return { update }
}
