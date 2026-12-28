import { GM_addStyle, GM_registerMenuCommand, unsafeWindow } from "$"
import { installFeedFilter } from "./feed"
import { installLiveRoom } from "./live"
import { t } from "./messages"
import { installPageItems } from "./page-items"
import { pageStyles } from "./page-styles"
import { installPlayback } from "./playback"
import { preferences, setPreference } from "./preferences"
import { createSettings } from "./settings"
import { installSidebar } from "./sidebar"

function waitForBody() {
  return new Promise<void>((resolve) => {
    const observer = new MutationObserver(() => {
      if (!document.body) return
      observer.disconnect()
      resolve()
    })
    observer.observe(document, { childList: true, subtree: true })
  })
}

async function start() {
  const started = Symbol.for("douyin-evolved.started")
  if (Reflect.get(document, started) || document.getElementById("dye-toggle")) return
  Reflect.set(document, started, true)

  // The first recommendation response can arrive before the page has a body.
  const liveHost = location.hostname === "live.douyin.com"
  const page = typeof unsafeWindow === "undefined" ? window : unsafeWindow
  if (!liveHost) installFeedFilter(page, () => preferences.getState().skipAds)

  if (!document.body) await waitForBody()
  GM_addStyle(pageStyles)
  const general = createSettings(false)
  const live = createSettings(true)
  const sidebar = installSidebar(general.trigger, liveHost)
  const resumePlayback = liveHost ? undefined : installPlayback()
  installPageItems(page, liveHost)
  installLiveRoom(liveHost, live, sidebar, resumePlayback)

  function registerMenus() {
    const copy = t()
    GM_registerMenuCommand(copy.settings, general.open, { id: "douyin-evolved-settings" })
    GM_registerMenuCommand(copy.liveSettings, live.open, { id: "douyin-evolved-live" })
    GM_registerMenuCommand(copy.toggleSidebar, sidebar.toggle, { id: "douyin-evolved-sidebar" })
    GM_registerMenuCommand(
      copy.toggleStyle,
      () => setPreference("styled", !preferences.getState().styled),
      { id: "douyin-evolved-style" },
    )
    if (!liveHost) {
      GM_registerMenuCommand(
        preferences.getState().skipAds ? copy.disableFilter : copy.enableFilter,
        () => setPreference("skipAds", !preferences.getState().skipAds),
        { id: "douyin-evolved-ads" },
      )
    }
  }
  registerMenus()
  preferences.subscribe((state, previous) => {
    if (state.locale !== previous.locale || state.skipAds !== previous.skipAds) registerMenus()
  })
}

void start()
