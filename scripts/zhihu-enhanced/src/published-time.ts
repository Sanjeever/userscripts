import { copy, locale } from "./messages"

const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })

export function syncPublishedTime(
  item: HTMLElement,
  previous?: HTMLTimeElement,
): HTMLTimeElement | undefined {
  const article = item.matches(".Post-Main")
  const dateField = article ? "datePublished" : "dateCreated"
  const source = item.querySelector<HTMLMetaElement>(`:scope > meta[itemprop="${dateField}"]`)
  const author = item.querySelector(
    article
      ? ":scope > .Post-Header .Post-Author .AuthorInfo-content"
      : ":scope > .ContentItem-meta .AnswerItem-authorInfo .AuthorInfo-content",
  )
  const date = source?.content && new Date(source.content)

  if (!author || !date || !Number.isFinite(date.getTime())) {
    previous?.remove()
    return
  }

  const time = previous ?? document.createElement("time")
  if (!previous) {
    time.dataset.zhihuEnhancedPublished = ""
    time.lang = locale
  }
  const timestamp = date.toISOString()
  if (time.dateTime !== timestamp) {
    time.dateTime = timestamp
    time.textContent = copy.publishedOn(dateFormatter.format(date))
  }
  if (time.parentElement !== author) author.append(time)
  return time
}
