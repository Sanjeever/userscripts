const nonBlank = [
  ".AppHeader",
  ".Card",
  ".Comments-container",
  ".ContentItem",
  ".Modal-content",
  ".Modal-wrapper",
  ".Popover-content",
  ".Post-RichTextContainer",
  ".QuestionHeader-main",
  ".QuestionHeader-footer-inner",
  ".QuestionPage > [data-zop-question]",
  "a",
  "button",
  "label",
  "[contenteditable]",
  '[role="button"], [role="link"], [role="dialog"], [role="menu"], [role="tab"]',
].join(", ")

const commentToggle =
  ".ContentItem-actions--hotCommentExpanded > button.ContentItem-action:has(.ZDI--ChatBubbleFill24, .Zi--Comment)"

const previewToggles =
  ":is(.TopstoryItem, .Question-mainColumn .List-item) :is(.AnswerItem, .ArticleItem) button.ContentItem-rightButton:has(.ContentItem-arrowIcon.is-active)"

const questionToggle =
  ":is(.QuestionHeader .QuestionHeader-footer .QuestionHeader-actions, .QuestionPage > [data-zop-question] > div:has(> .QuestionButtonGroup)) button:has(.Zi--ArrowUp)"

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
    target.closest(nonBlank) ||
    [...target.childNodes].some(
      (node) => node.nodeType === Node.TEXT_NODE && node.textContent?.trim(),
    ) ||
    window.getSelection()?.isCollapsed === false
  ) {
    return
  }

  // Comment dialogs handle their backdrop clicks themselves.
  if (document.querySelector(".Modal-content:has(> .css-tpyajk, .CommentContent)")) return

  for (const panel of document.querySelectorAll(".Comments-container")) {
    if (panel.getClientRects().length && !hasDraft(panel)) {
      panel.closest(".ContentItem")?.querySelector<HTMLButtonElement>(commentToggle)?.click()
    }
  }

  for (const toggle of document.querySelectorAll<HTMLButtonElement>(previewToggles)) {
    const item = toggle.closest(".ContentItem")
    if (item && toggle.getClientRects().length && !hasDraft(item)) toggle.click()
  }

  document.querySelector<HTMLButtonElement>(questionToggle)?.click()
}
