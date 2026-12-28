import { compact, tabItem } from "./dom"
import { profileURL } from "./block-service"
import {
  activeVideo,
  feedItem,
  ignore,
  liveSurface,
  qualityPlayer,
  videoKey,
  videoModal,
  visible,
} from "./video"

export const authorCards = ":is(#videoSideCard, #relatedVideoCard, #searchSideCard)"
export const authorFollow = ".author-card-follow-btn, .author-card-followed-btn"
export const authorPanel = '[id^="semiTabPanelauthor_card"], [role="tabpanel"]'
export const authorTab = '[aria-controls^="semiTabPanelauthor_card"]'
export const feedNickname = '[data-e2e="feed-video-nickname"], .account-name-text'
export const videoAvatar = '[data-e2e="video-avatar"]'
export const profileLink = 'a[href*="/user/"]'
const outsideAuthor =
  '[hidden], [aria-hidden="true"], [data-e2e="author-card-list"], ' +
  '[data-e2e="scroll-list"], [data-e2e="comment-item"]'
const authorControls = 'button, [role="button"], [data-e2e*="follow"], .semi-button'
const followedLabel = /^(已关注|互相关注|相互关注|已?互关|取消关注)$/

export interface Author {
  name: string
  url?: string
  follow: Element
  following: boolean
}

function nickname(el?: Element | null) {
  return (
    el?.textContent
      .trim()
      .replace(/^[@＠]\s*/, "")
      .trim() || ""
  )
}

function videoAuthor() {
  const video = activeVideo()
  if (!video) return
  const excluded = [outsideAuthor, authorCards, ignore].join(", ")
  const byline = Array.from(
    video.querySelectorAll(feedNickname + ', [data-e2e="video-author"] ' + profileLink),
  ).filter((el) => !el.closest(excluded))
  const nameNode = byline.find((el) => el.matches(".account-name-text")) ?? byline[0]
  const name = nickname(nameNode).replace(/\s*·\s*\d+\s*(?:秒|分钟|小时|天|周|个月|年)前$/, "")
  // Only the avatar may link to the profile. Restrict both sources to the active clip.
  const links = new Set<Element>()
  for (const node of [...byline, ...video.querySelectorAll(videoAvatar)]) {
    const link = node.closest(profileLink) ?? node.querySelector(profileLink)
    if (link && !link.closest(excluded)) links.add(link)
  }
  return { name, links }
}

function shownFollow(el: Element) {
  // Allow a panel that is still sliding into the viewport.
  return (
    !el.closest(outsideAuthor) &&
    el.getClientRects().length > 0 &&
    getComputedStyle(el).visibility !== "hidden"
  )
}

function isFollowing(follow: Element) {
  return [follow, ...follow.querySelectorAll(authorControls)].some(
    (el) =>
      el.matches('.author-card-followed-btn, [aria-pressed="true"]') ||
      [el.textContent, el.getAttribute("aria-label"), el.getAttribute("title")].some((text) =>
        followedLabel.test(compact(text)),
      ),
  )
}

function isFollowControl(el: Element) {
  const label =
    compact(el.textContent) ||
    compact(el.getAttribute("aria-label")) ||
    compact(el.getAttribute("title"))
  return (
    (el.matches('[data-e2e="follow-button"]') ||
      /^[+＋]?(关注|回关)$/.test(label) ||
      followedLabel.test(label)) &&
    shownFollow(el)
  )
}

function resolveAuthor(
  row: Element,
  follow: Element,
  nameNode: Element | null,
): Author | undefined {
  const links = Array.from(row.querySelectorAll(profileLink)).filter(
    (el) => !el.closest(outsideAuthor),
  )
  const video = videoAuthor()
  // Profile links may include follower counts, so prefer the separate name node.
  let name = nickname(nameNode ?? links.find((link) => nickname(link)))
  if (!name) {
    const label = Array.from(row.querySelectorAll("span, div, strong")).find(
      (el) =>
        !el.closest(outsideAuthor) &&
        !el.contains(follow) &&
        (nickname(el) === video?.name ||
          (/^[@＠].+/.test(el.textContent.trim()) && !/粉丝|获赞/.test(el.textContent))),
    )
    name = nickname(label)
  }
  if (!name || (!links.length && video?.name && name !== video.name)) return
  if (video?.name) links.push(...video.links)
  const urls = new Set(links.map((link) => profileURL(link.getAttribute("href"))))
  if (urls.size > 1 || urls.has(undefined)) return
  return { name, follow, url: urls.values().next().value, following: isFollowing(follow) }
}

export function currentAuthor(): Author | undefined {
  // In newer layouts the author row can sit outside an empty Semi tab panel.
  for (const follow of document.querySelectorAll(authorFollow)) {
    if (!shownFollow(follow)) continue
    const panel = follow.closest(authorPanel)
    const tab =
      document.getElementById(panel?.getAttribute("aria-labelledby") ?? "") ??
      follow.closest(authorCards)?.querySelector(authorTab)
    if (tab?.getAttribute("aria-selected") === "false") continue
    let row = follow.parentElement
    for (
      let depth = 0;
      depth < 4 && row && row !== document.body;
      depth++, row = row.parentElement
    ) {
      const name = row.querySelector(".author-card-user-name")
      if (name && !name.closest(outsideAuthor)) return resolveAuthor(row, follow, name)
      if (row === panel || row.matches(authorCards)) break
    }
  }

  // Older layouts share a card with comments or mount the panel separately.
  for (const tab of document.querySelectorAll(authorTab + ", " + authorCards + " " + tabItem)) {
    if (!tab.matches('[aria-selected="true"], .semi-tabs-tab-active') || tab.closest(outsideAuthor))
      continue
    if (
      !tab.matches(authorTab) &&
      !/^TA的作品$/i.test(compact(tab.textContent || tab.getAttribute("aria-label")))
    )
      continue
    const card = tab.closest(authorCards)
    const panel =
      document.getElementById(tab.getAttribute("aria-controls") ?? "") ??
      Array.from(card?.querySelectorAll(authorPanel) ?? []).find(
        (el) => tab.id && el.getAttribute("aria-labelledby") === tab.id,
      )
    for (const area of [panel, card]) {
      if (!area) continue
      const follow =
        Array.from(area.querySelectorAll(authorControls)).find(isFollowControl) ??
        Array.from(area.querySelectorAll("div, span")).find(isFollowControl)
      if (!follow) continue
      for (let row = follow.parentElement; row && area.contains(row); row = row.parentElement) {
        if (/粉丝|获赞/.test(row.textContent) || row.querySelector(profileLink)) {
          return resolveAuthor(row, follow, row.querySelector(".author-card-user-name"))
        }
      }
    }
  }
}

export function sameAuthor(current: Author | undefined, author: Author): current is Author {
  return (
    !!current &&
    current.url === author.url &&
    current.follow === author.follow &&
    current.name === author.name
  )
}

export function currentClip(follow: Element) {
  // A detail view can cover a second player still mounted in the feed.
  const modal = follow.closest(videoModal)
  const scope = modal ?? follow.closest("#douyin-right-container") ?? document
  const marked = modal
    ? Array.from(modal.querySelectorAll('[data-e2e="feed-active-video"]')).find((el) => visible(el))
    : activeVideo()
  const active =
    marked ??
    Array.from(scope.querySelectorAll("video")).find(
      (el) => !el.closest(authorCards + ", " + liveSurface) && visible(el),
    )
  if (!active) return
  const card =
    active.closest(feedItem) ?? (marked ? active : active.closest(qualityPlayer)) ?? active
  return { card, key: videoKey(active, card), url: location.href }
}
