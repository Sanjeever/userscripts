import { zhihuSelectors } from "./site"

const selectors = zhihuSelectors.collapse

function hasDraft(container: Element) {
  return [...container.querySelectorAll('[contenteditable="true"]')].some(
    (editor) => editor.textContent?.trim() || editor.querySelector("img"),
  )
}

export function collapseOnBlankClick(event: MouseEvent) {
  const { target } = event
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.detail === 0 ||
    !(target instanceof HTMLElement) ||
    !target.matches("html, body, main, section, div") ||
    (!target.matches("html, body, div:has(> div > aside[data-tshape-right-sidebar])") &&
      !target.closest("main")) ||
    target.closest(selectors.nonBlank) ||
    [...target.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    ) ||
    window.getSelection()?.isCollapsed === false
  ) {
    return
  }

  // Comment dialogs handle their backdrop clicks themselves.
  if (document.querySelector(selectors.commentDialog)) return

  for (const panel of document.querySelectorAll(selectors.commentContainer)) {
    if (panel.getClientRects().length && !hasDraft(panel)) {
      panel
        .closest(zhihuSelectors.contentItem)
        ?.querySelector<HTMLButtonElement>(selectors.commentToggle)
        ?.click()
    }
  }

  for (const toggle of document.querySelectorAll<HTMLButtonElement>(selectors.previewToggles)) {
    const item = toggle.closest(zhihuSelectors.contentItem)
    if (item && toggle.getClientRects().length && !hasDraft(item)) toggle.click()
  }

  document.querySelector<HTMLButtonElement>(selectors.questionToggle)?.click()
}
