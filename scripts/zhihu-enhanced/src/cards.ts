import { readSiteJson } from "./authors"
import { normalizeKeyword } from "./keywords"
import type { BlockedAuthor } from "./preferences"
import type { PageKind } from "./routes"
import { zhihuSelectors } from "./site"
import { getProfilePath, parseUrl } from "./urls"

const cardSelectors: Partial<Record<PageKind, string>> = zhihuSelectors.card

export function getCardSelector(kind: PageKind) {
  return cardSelectors[kind]
}

export function makeCardFilter(
  kind: PageKind,
  url: URL,
  keywords: string[],
  authors: BlockedAuthor[],
) {
  const terms = kind === "feed" || kind === "search" ? keywords.map(normalizeKeyword) : []
  const paths = new Set(authors.map(({ path }) => path))
  const ids = new Set(authors.flatMap(({ id }) => (id ? [id] : [])))

  function hasBlockedAuthor(card: HTMLElement) {
    if (!paths.size) return false
    const item = card.matches(zhihuSelectors.contentItem)
      ? card
      : card.querySelector(zhihuSelectors.contentItem)
    const metadata = readSiteJson<{ card?: { content?: { author_member_hash_id?: unknown } } }>(
      item?.getAttribute("data-za-extra-module") ?? null,
    )
    const id = metadata?.card?.content?.author_member_hash_id
    if (typeof id === "string" && ids.has(id)) return true

    const author = item?.querySelector(zhihuSelectors.cardAuthor)
    const profile = author?.querySelector<HTMLAnchorElement>(zhihuSelectors.cardAuthorLink)
    const meta = author?.querySelector<HTMLMetaElement>(zhihuSelectors.cardAuthorMeta)
    const path = getProfilePath(profile?.href ?? meta?.content ?? "")
    return path !== undefined && paths.has(path)
  }

  return (card: HTMLElement): HTMLElement | undefined => {
    if (card.matches(zhihuSelectors.cardAd) || card.querySelector(zhihuSelectors.feedAd)) {
      return
    }

    if (kind === "answer") {
      const itemUrl = card.querySelector<HTMLMetaElement>(zhihuSelectors.cardMetaUrl)?.content
      if (card.closest(zhihuSelectors.answerContent) || !itemUrl) return
      const canonical = parseUrl(itemUrl, url)
      if (!canonical || canonical.pathname.replace(/\/$/, "") === url.pathname.replace(/\/$/, "")) {
        return
      }
    }

    const title = card.querySelector(zhihuSelectors.title)?.textContent
    const normalizedTitle = title && terms.length ? normalizeKeyword(title) : ""
    if (!terms.some((term) => normalizedTitle.includes(term)) && !hasBlockedAuthor(card)) return

    if (kind === "question" || kind === "answer") {
      const row = card.closest<HTMLElement>(zhihuSelectors.cardRow)
      if (row?.querySelectorAll(zhihuSelectors.cardAnswer).length === 1) return row
    }
    return card
  }
}
