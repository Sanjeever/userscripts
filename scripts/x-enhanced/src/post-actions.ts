import { getPostArticle } from "./exact-time"
import { copy } from "./messages"
import { readPostMarkdown } from "./post-markdown"
import { xSelectors } from "./site"

const timers = new WeakMap<HTMLButtonElement, number>()

function findActionGroup(article: Element) {
  for (const group of article.querySelectorAll('[role="group"]')) {
    if (group.closest("article") !== article || group.closest(xSelectors.timeline.embeddedPost))
      continue
    return group
  }
}

function setLabel(button: HTMLButtonElement, text: string, label: string) {
  button.textContent = text
  button.title = label
  button.setAttribute("aria-label", label)
}

function reset(button: HTMLButtonElement) {
  setLabel(button, "MD", copy.copyPostMarkdown)
}

function flash(button: HTMLButtonElement, text: string, label: string) {
  setLabel(button, text, label)
  window.clearTimeout(timers.get(button))
  timers.set(
    button,
    window.setTimeout(() => {
      if (button.isConnected) reset(button)
    }, 1600),
  )
}

async function copyRow(row: HTMLElement, button: HTMLButtonElement) {
  const markdown = readPostMarkdown(row)
  if (!markdown) {
    flash(button, "!", copy.postCopyFailed)
    return
  }
  try {
    await navigator.clipboard.writeText(markdown)
    flash(button, "✓", copy.postCopied)
  } catch {
    flash(button, "!", copy.postCopyFailed)
  }
}

export function syncCopyButton(row: HTMLElement, previous?: HTMLButtonElement) {
  const article = getPostArticle(row)
  const group = article ? findActionGroup(article) : undefined
  if (!group) {
    previous?.remove()
    return
  }

  const button = previous ?? document.createElement("button")
  if (!previous) {
    button.type = "button"
    button.className = "x-enhanced-copy"
    button.dataset.xEnhancedCopy = ""
    reset(button)
    button.addEventListener("click", (event) => {
      event.preventDefault()
      event.stopPropagation()
      void copyRow(row, button)
    })
  }
  if (button.parentElement !== group) group.append(button)
  return button
}
