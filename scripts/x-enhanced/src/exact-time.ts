import { locale } from "./messages"

const embeddedPost = '[data-slot="embedded-tweet-frame"]'
const postTime = "time[datetime]"

const formatter = new Intl.DateTimeFormat(locale, {
  dateStyle: "medium",
  timeStyle: "short",
})

export function getPostArticle(row: HTMLElement) {
  if (row.localName === "article") return row
  return row.querySelector('article[data-testid="tweet"]') ?? row.querySelector("article")
}

export function findPostTime(article: Element): HTMLTimeElement | undefined {
  for (const time of article.querySelectorAll<HTMLTimeElement>(postTime)) {
    if (time.closest("article") !== article || time.closest(embeddedPost)) continue
    return time
  }
}

export function formatPostDate(date: Date) {
  return formatter.format(date)
}

export function syncExactTime(row: HTMLElement, previous?: HTMLSpanElement) {
  const article = getPostArticle(row)
  const time = article ? findPostTime(article) : undefined
  const date = time?.dateTime ? new Date(time.dateTime) : undefined

  if (!time || !date || !Number.isFinite(date.getTime())) {
    previous?.remove()
    return
  }

  const label = formatPostDate(date)
  const element = previous ?? document.createElement("span")
  if (!previous) {
    element.dataset.xEnhancedTime = ""
    element.lang = locale
  }
  if (element.textContent !== label) element.textContent = label
  if (time.nextSibling !== element) time.after(element)
  return element
}
