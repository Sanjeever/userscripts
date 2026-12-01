import { GM_addStyle, monkeyWindow } from "$"
import pageCss from "./page.css?raw"
import { preferences } from "./preferences"
import { startTimeline } from "./timeline"

GM_addStyle(pageCss)
const updateTimeline = startTimeline(preferences.getState)

function applyPreferences() {
  const root = document.documentElement
  const { hideReposts, hideQuotes } = preferences.getState()
  root.toggleAttribute("data-x-enhanced-hide-reposts", hideReposts)
  root.toggleAttribute("data-x-enhanced-hide-quotes", hideQuotes)
  updateTimeline()
}

applyPreferences()
preferences.subscribe(applyPreferences)
monkeyWindow.addEventListener("urlchange", updateTimeline)
