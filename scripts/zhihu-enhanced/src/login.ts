import type { PageKind } from "./routes"
import { zhihuSelectors } from "./site"

export function watchAutomaticLogin() {
  let interacted = false
  let dismissed = false
  let enabled = false
  let page = location.pathname
  const selector = zhihuSelectors.login.modal

  function recordInteraction(event: Event) {
    if (event.isTrusted) {
      interacted = true
      observer.disconnect()
    }
  }

  function dismiss(wrapper: Element) {
    if (!enabled || interacted || dismissed) return
    const button = wrapper.querySelector<HTMLButtonElement>(zhihuSelectors.login.closeButton)
    if (!button?.getClientRects().length || button.disabled) return

    dismissed = true
    observer.disconnect()
    button.click()
  }

  const observer = new MutationObserver((records) => {
    for (const { target, addedNodes } of records) {
      if (target instanceof Element) {
        const wrapper = target.closest(selector)
        if (wrapper) dismiss(wrapper)
      }
      for (const node of addedNodes) {
        if (!(node instanceof Element)) continue
        const wrapper = node.matches(selector) ? node : node.querySelector(selector)
        if (wrapper) dismiss(wrapper)
      }
    }
  })

  window.addEventListener("pointerdown", recordInteraction, true)
  window.addEventListener("keydown", recordInteraction, true)
  window.addEventListener("click", recordInteraction, true)

  return (kind: PageKind, active: boolean) => {
    if (page !== location.pathname) {
      page = location.pathname
      interacted = false
      dismissed = false
    }

    enabled = active && (kind === "question" || kind === "answer" || kind === "article")
    observer.disconnect()
    if (!enabled || interacted || dismissed || !document.body) return

    const current = document.querySelector(selector)
    if (current) dismiss(current)
    if (!dismissed) observer.observe(document.body, { childList: true, subtree: true })
  }
}
