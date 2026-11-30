import { readSiteJson } from "./authors"
import { normalizeKeyword } from "./keywords"
import type { BlockedAuthor } from "./preferences"
import type { PageKind } from "./routes"
import { getProfilePath, parseUrl } from "./urls"

const titleSelector = ".ContentItem-title, .HotItem-title, .PinItem-title, .ZVideoItem-title"

const cardSelectors: Partial<Record<PageKind, string>> = {
  feed: ".TopstoryItem, .HotItem",
  search: ".SearchResult-Card",
  question: ".Question-mainColumn .AnswerItem",
  answer: ".Question-mainColumn .AnswerItem",
}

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
    const item = card.matches(".ContentItem") ? card : card.querySelector(".ContentItem")
    const metadata = readSiteJson<{ card?: { content?: { author_member_hash_id?: unknown } } }>(
      item?.getAttribute("data-za-extra-module") ?? null,
    )
    const id = metadata?.card?.content?.author_member_hash_id
    if (typeof id === "string" && ids.has(id)) return true

    const author = item?.querySelector('[itemprop="author"]:not(.FeedSource-byline)')
    const profile = author?.querySelector<HTMLAnchorElement>("a.UserLink-link[href]")
    const meta = author?.querySelector<HTMLMetaElement>('meta[itemprop="url"]')
    const path = getProfilePath(profile?.href ?? meta?.content ?? "")
    return path !== undefined && paths.has(path)
  }

  return (card: HTMLElement): HTMLElement | undefined => {
    if (card.matches(".TopstoryItem--advertCard") || card.querySelector(".Pc-feedAd-new-card")) {
      return
    }

    if (kind === "answer") {
      const itemUrl = card.querySelector<HTMLMetaElement>(':scope > meta[itemprop="url"]')?.content
      if (card.closest(".QuestionAnswer-content") || !itemUrl) return
      const canonical = parseUrl(itemUrl, url)
      if (!canonical || canonical.pathname.replace(/\/$/, "") === url.pathname.replace(/\/$/, "")) {
        return
      }
    }

    const title = card.querySelector(titleSelector)?.textContent
    const normalizedTitle = title && terms.length ? normalizeKeyword(title) : ""
    if (!terms.some((term) => normalizedTitle.includes(term)) && !hasBlockedAuthor(card)) return

    if (kind === "question" || kind === "answer") {
      const row = card.closest<HTMLElement>(".List-item, .AnswerCard")
      if (row?.querySelectorAll(".AnswerItem").length === 1) return row
    }
    return card
  }
}
