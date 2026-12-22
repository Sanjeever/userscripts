import { getPostArticle } from "./exact-time"
import { copy } from "./messages"
import { readPostMarkdown } from "./post-markdown"
import { xSelectors } from "./site"

const timers = new WeakMap<HTMLButtonElement, number>()
const statuses = new WeakMap<HTMLButtonElement, HTMLSpanElement>()

function findActionGroup(article: Element) {
  for (const group of article.querySelectorAll('[role="group"]')) {
    if (group.closest("article") !== article || group.closest(xSelectors.timeline.embeddedPost))
      continue
    return group
  }
}

function setSymbol(button: HTMLButtonElement, symbol: string) {
  const label = button.querySelector("span")
  if (label) label.textContent = symbol
}

function reset(button: HTMLButtonElement) {
  setSymbol(button, "MD")
  const status = statuses.get(button)
  if (status) status.textContent = ""
}

function report(button: HTMLButtonElement, symbol: string, message: string) {
  setSymbol(button, symbol)
  const status = statuses.get(button)
  if (status) status.textContent = message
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
    report(button, "!", copy.postCopyFailed)
    return
  }
  try {
    await navigator.clipboard.writeText(markdown)
    report(button, "✓", copy.postCopied)
  } catch {
    report(button, "!", copy.postCopyFailed)
  }
}

export function syncCopyButton(row: HTMLElement, previous?: HTMLButtonElement) {
  const article = getPostArticle(row)
  const group = article ? findActionGroup(article) : undefined
  if (!group) {
    if (previous) {
      previous.remove()
      statuses.get(previous)?.remove()
    }
    return
  }

  const button = previous ?? document.createElement("button")
  if (!previous) {
    button.type = "button"
    button.className = "x-enhanced-copy"
    button.dataset.xEnhancedCopy = ""
    button.title = copy.copyPostMarkdown
    button.setAttribute("aria-label", copy.copyPostMarkdown)
    const symbol = document.createElement("span")
    symbol.setAttribute("aria-hidden", "true")
    symbol.textContent = "MD"
    button.append(symbol)
    button.addEventListener("click", (event) => {
      event.preventDefault()
      event.stopPropagation()
      void copyRow(row, button)
    })
  }

  let status = statuses.get(button)
  if (!status) {
    status = document.createElement("span")
    status.className = "x-enhanced-copy-status"
    status.setAttribute("role", "status")
    statuses.set(button, status)
  }
  if (button.parentElement !== group) {
    status.remove()
    group.append(button, status)
  }
  return button
}
