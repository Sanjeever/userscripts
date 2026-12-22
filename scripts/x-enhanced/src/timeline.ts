import { createAuthorMatcher, readPostAuthor } from "./author-filter"
import { syncExactTime } from "./exact-time"
import { syncCopyButton } from "./post-actions"
import type { Preferences } from "./preferences"

const hiddenTab = "data-x-enhanced-for-you"
const postKind = "data-x-enhanced-post"
const filteredAuthor = "data-x-enhanced-filtered-author"
const followSuggestions = "data-x-enhanced-follow-suggestions"
const cell = '[data-testid="cellInnerDiv"]'
const candidate = `${cell}, [data-href]:has(> article), article[data-testid="tweet"], [${postKind}], [${filteredAuthor}]`
const legacyQuote = /^(?:quote|quote tweet|quoted post|引用|引用推文|引用帖子|引用貼文)$/iu
const suggestionHeading = /^(?:who to follow|推荐关注|为你推荐关注|推薦關注|跟隨誰)$/iu
const legacyRepost =
  /(?:\b(?:reposted|retweeted)|已?(?:转发|转帖|轉發|轉貼|轉推)(?:了|过|過)?(?:这条推文|此貼文)?)$/iu

function getTimelineTabs(main: HTMLElement) {
  const tablists = main.querySelectorAll<HTMLElement>('[role="tablist"]')
  for (const tablist of tablists) {
    const tabs = [...tablist.querySelectorAll<HTMLElement>('[role="tab"]')]
    const following =
      tabs.find((tab) => tab.dataset.pinnedTimeline === "following") ??
      tabs.find((tab) =>
        /^(?:following|正在关注|关注|正在關注|關注|跟隨中)$/iu.test(tab.textContent.trim()),
      )
    const forYou =
      tabs.find((tab) => tab.dataset.pinnedTimeline === "for-you") ??
      tabs.find((tab) =>
        /^(?:for you|为你推荐|為你推薦|为你|為你|推薦給你)$/iu.test(tab.textContent.trim()),
      )
    if (following && forYou) return { tablist, following, forYou }
  }
}

function isFollowSuggestion(row: HTMLElement) {
  if (!row.matches(cell) || row.querySelector("article")) return false
  const heading = row.querySelector("h2, [role=heading]")
  return !!heading && suggestionHeading.test(heading.textContent.trim())
}

function getPostKind(row: HTMLElement) {
  if (row.matches("[data-href]")) {
    if (!/^\/[\w]+\/status\/\d+(?:[/?#]|$)/u.test(row.getAttribute("data-href") ?? "")) return
    const article = row.querySelector(":scope > article")
    if (!article) return

    const context = article.firstElementChild
    const repost = context?.querySelector(
      '[data-icon="icon-repost-fill"], use[href="#icon-repost-fill"]',
    )
    return postKinds(
      repost?.closest("article") === article,
      !!article.querySelector('[data-slot="embedded-tweet-frame"]'),
    )
  }

  const article =
    row.localName === "article" ? row : row.querySelector('article[data-testid="tweet"]')
  if (!article) return
  const context = article.querySelector('[data-testid="socialContext"]')
  const quote = [...article.querySelectorAll('div[id^="id__"] > div[dir] > span')].some((label) =>
    legacyQuote.test(label.textContent.trim()),
  )
  return postKinds(
    !!context && legacyRepost.test(context.textContent.trim()),
    quote || !!article.querySelector("article"),
  )
}

function postKinds(repost: boolean, quote: boolean) {
  if (repost) return quote ? "repost quote" : "repost"
  if (quote) return "quote"
}

function addRow(row: HTMLElement, rows: Set<HTMLElement>) {
  const outer = row.closest<HTMLElement>(cell) ?? row
  if (outer.parentElement?.closest(candidate)) return
  rows.add(outer)
}

function addCandidates(element: Element, rows: Set<HTMLElement>) {
  const parent = element.closest<HTMLElement>(candidate)
  if (parent) addRow(parent, rows)
  for (const row of element.querySelectorAll<HTMLElement>(candidate)) {
    addRow(row, rows)
  }
}

export function startTimeline(readPreferences: () => Preferences) {
  const root = document.documentElement
  const rows = new Set<HTMLElement>()
  const exactTimes = new Map<HTMLElement, HTMLSpanElement>()
  const copyButtons = new Map<HTMLElement, HTMLButtonElement>()
  let column: HTMLElement | undefined
  let tablist: HTMLElement | undefined
  let attemptedTab: HTMLElement | undefined
  let concealedTab: HTMLElement | undefined
  let tabsChanged = true
  let frame = 0
  let matchesAuthor: ReturnType<typeof createAuthorMatcher>

  function schedule() {
    if (!frame) frame = requestAnimationFrame(update)
  }

  function conceal(tab?: HTMLElement) {
    if (concealedTab === tab) return
    concealedTab?.removeAttribute(hiddenTab)
    tab?.setAttribute(hiddenTab, "")
    concealedTab = tab
  }

  function updateTabs(main: HTMLElement, enabled: boolean) {
    const tabs = enabled ? getTimelineTabs(main) : undefined
    tablist = tabs?.tablist
    if (!tabs) {
      attemptedTab = undefined
      conceal()
      return
    }

    const { following, forYou } = tabs
    if (concealedTab && concealedTab !== forYou) conceal()
    if (following.getAttribute("aria-selected") === "true") {
      attemptedTab = undefined
      conceal(forYou)
    } else if (forYou.getAttribute("aria-selected") === "true") {
      conceal()
      if (attemptedTab !== following) {
        attemptedTab = following
        following.click()
      }
    }
  }

  function update() {
    frame = 0
    const options = readPreferences()
    const home = location.pathname === "/home" || location.pathname === "/"
    const main = home ? document.querySelector<HTMLElement>("main") : null
    // X changes the URL while its photo viewer overlays the mounted timeline.
    const photo = /^\/[\w]+\/status\/\d+\/photo\/\d+\/?$/u.test(location.pathname)
    const next = main
      ? (main.querySelector<HTMLElement>('[data-testid="primaryColumn"]') ?? main)
      : photo && column?.isConnected
        ? column
        : undefined
    root.toggleAttribute("data-x-enhanced-home", !!next)
    if (next !== column) {
      column = next
      attemptedTab = undefined
      tabsChanged = true
      rows.clear()
      if (column) addCandidates(column, rows)
    }

    if (tabsChanged) {
      tabsChanged = false
      if (column) updateTabs(column, options.followingOnly)
      else {
        tablist = undefined
        conceal()
      }
    }

    for (const row of rows) {
      if (!column?.contains(row)) continue
      if (options.showExactTime) {
        const time = syncExactTime(row, exactTimes.get(row))
        if (time) exactTimes.set(row, time)
        else exactTimes.delete(row)
      } else {
        exactTimes.get(row)?.remove()
        exactTimes.delete(row)
      }
      const copied = syncCopyButton(row, copyButtons.get(row))
      if (copied) copyButtons.set(row, copied)
      else copyButtons.delete(row)
      if (options.hideReposts || options.hideQuotes) {
        const kind = getPostKind(row)
        if (kind) row.setAttribute(postKind, kind)
        else row.removeAttribute(postKind)
      }
      if (options.hideFollowSuggestions) {
        row.toggleAttribute(followSuggestions, isFollowSuggestion(row))
      }
      if (matchesAuthor) {
        const author = readPostAuthor(row)
        row.toggleAttribute(filteredAuthor, !!author && matchesAuthor(author))
      } else {
        row.removeAttribute(filteredAuthor)
      }
    }
    for (const row of exactTimes.keys()) {
      if (!row.isConnected) exactTimes.delete(row)
    }
    for (const row of copyButtons.keys()) {
      if (!row.isConnected) copyButtons.delete(row)
    }
    rows.clear()
  }

  const observer = new MutationObserver((records) => {
    if (!column?.isConnected) {
      if (column || location.pathname === "/home" || location.pathname === "/") schedule()
      return
    }
    const options = readPreferences()
    for (const { target, addedNodes, attributeName } of records) {
      if (!matchesAuthor && (attributeName === "href" || attributeName === "alt")) continue
      const element = target instanceof Element ? target : target.parentElement
      if (!element || !column.contains(element)) continue

      if (options.followingOnly && (!tablist?.isConnected || tablist.contains(element))) {
        tabsChanged = true
      }
      for (const node of addedNodes) {
        if (!(node instanceof Element)) continue
        addCandidates(node, rows)
      }
      const row = element.closest<HTMLElement>(candidate)
      if (row) addRow(row, rows)
    }
    if (tabsChanged || rows.size) schedule()
  })

  observer.observe(document.body, {
    childList: true,
    subtree: true,
    characterData: true,
    attributes: true,
    attributeFilter: [
      "alt",
      "aria-selected",
      "data-href",
      "data-icon",
      "data-pinned-timeline",
      "data-slot",
      "datetime",
      "href",
    ],
  })
  return () => {
    if (frame) cancelAnimationFrame(frame)
    matchesAuthor = createAuthorMatcher(readPreferences())
    tabsChanged = true
    attemptedTab = undefined
    if (column) addCandidates(column, rows)
    update()
  }
}
