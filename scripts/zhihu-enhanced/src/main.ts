import { GM_addStyle, GM_registerMenuCommand, GM_unregisterMenuCommand, monkeyWindow } from "$"
import { ContentEnhancer } from "./content"
import { watchAutomaticLogin } from "./login"
import { copy } from "./messages"
import pageCss from "./page.css?raw"
import { usePreferences } from "./preferences"
import { getPageKind } from "./routes"
import { createUi } from "./ui"
import { getProfilePath } from "./urls"

const updateLogin = watchAutomaticLogin()

function start() {
  const root = document.documentElement
  let url = new URL(location.href)
  let kind = getPageKind(url)
  let paused = false
  let revealed = false
  let pauseMenu: ReturnType<typeof GM_registerMenuCommand> | undefined
  let searchRoot: HTMLElement | null = null
  let matchCount = 0

  const ui = createUi(() => {
    revealed = !revealed
    root.toggleAttribute("data-zhihu-enhanced-reveal", revealed)
    ui.renderSearch(searchRoot, matchCount, revealed)
  })

  const content = new ContentEnhancer((main, matched) => {
    searchRoot =
      kind === "search" ? (main?.querySelector<HTMLElement>(".SearchMain") ?? null) : null
    matchCount = matched
    ui.renderSearch(searchRoot, matchCount, revealed)
    ui.renderProfile(
      kind === "profile"
        ? (main?.querySelector<HTMLElement>(".ProfileHeader-contentHead") ?? null)
        : null,
      kind === "profile" ? getProfilePath(url.href) : undefined,
    )
  })

  function active() {
    return kind !== "other" && !paused
  }

  function supportsReaderCleanup() {
    return !/^\/(?:signin|signup|account|creator)(?:\/|$)/.test(url.pathname)
  }

  function applyLayout() {
    root.toggleAttribute(
      "data-zhihu-enhanced-layout",
      active() && usePreferences.getState().wideLayout,
    )
  }

  function updateEnhancements() {
    content.stop()
    root.toggleAttribute("data-zhihu-enhanced-reader", supportsReaderCleanup() && !paused)
    if (active()) {
      root.dataset.zhihuEnhancedPage = kind
      root.toggleAttribute("data-zhihu-enhanced-reveal", kind === "search" && revealed)
      content.start({ kind, url, ...usePreferences.getState() })
    } else {
      delete root.dataset.zhihuEnhancedPage
      root.removeAttribute("data-zhihu-enhanced-reveal")
    }
    applyLayout()
    updateLogin(kind, active())
  }

  function updatePauseMenu() {
    if (pauseMenu !== undefined) GM_unregisterMenuCommand(pauseMenu)
    pauseMenu = undefined
    if (kind === "other" && !supportsReaderCleanup()) return

    pauseMenu = GM_registerMenuCommand(paused ? copy.resume : copy.pause, () => {
      paused = !paused
      updateEnhancements()
      updatePauseMenu()
    })
  }

  function navigate() {
    const next = new URL(location.href)
    if (next.pathname === url.pathname && next.search === url.search) return

    const nextKind = getPageKind(next)
    const sameSearch =
      nextKind === "search" &&
      kind === "search" &&
      next.searchParams.get("q") === url.searchParams.get("q") &&
      next.searchParams.get("type") === url.searchParams.get("type")
    if (!sameSearch) revealed = false

    url = next
    kind = nextKind
    paused = false
    updateEnhancements()
    updatePauseMenu()
  }

  GM_addStyle(pageCss)
  GM_registerMenuCommand(copy.settings, ui.openSettings)
  updateEnhancements()
  updatePauseMenu()
  monkeyWindow.addEventListener("urlchange", navigate)
  usePreferences.subscribe((state) => {
    applyLayout()
    if (active()) content.setFilters({ kind, url, ...state })
  })
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", start, { once: true })
} else {
  start()
}
