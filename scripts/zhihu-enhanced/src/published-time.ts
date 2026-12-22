import { copy, locale } from "./messages"
import { zhihuSelectors } from "./site"

const dateFormatter = new Intl.DateTimeFormat(locale, { dateStyle: "medium" })

export function syncPublishedTime(
  item: HTMLElement,
  previous?: HTMLTimeElement,
): HTMLTimeElement | undefined {
  const article = item.matches(zhihuSelectors.publishedTime.articleItem)
  const meta = article
    ? zhihuSelectors.publishedTime.articleMeta
    : zhihuSelectors.publishedTime.defaultMeta
  const source = item.querySelector<HTMLMetaElement>(meta)
  const author = item.querySelector(
    article
      ? zhihuSelectors.publishedTime.articleAuthor
      : zhihuSelectors.publishedTime.defaultAuthor,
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
