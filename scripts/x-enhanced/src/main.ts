import { GM_addStyle, GM_registerMenuCommand, monkeyWindow } from "$"
import pageCss from "./page.css?raw"
import { preferences } from "./preferences"
import { copy } from "./messages"
import { openSettings } from "./settings"
import { startTimeline } from "./timeline"

GM_addStyle(pageCss)
const updateTimeline = startTimeline(preferences.getState)

function applyPreferences() {
  const root = document.documentElement
  const options = preferences.getState()
  root.toggleAttribute("data-x-enhanced-hide-reposts", options.hideReposts)
  root.toggleAttribute("data-x-enhanced-hide-quotes", options.hideQuotes)
  root.toggleAttribute("data-x-enhanced-hide-grok", options.hideGrok)
  root.toggleAttribute("data-x-enhanced-hide-premium", options.hidePremium)
  root.toggleAttribute("data-x-enhanced-hide-suggestions", options.hideFollowSuggestions)
  root.toggleAttribute("data-x-enhanced-hide-views", options.hideViews)
  root.toggleAttribute("data-x-enhanced-hide-counts", options.hideEngagementCounts)
  root.toggleAttribute("data-x-enhanced-wide", options.wideTimeline)
  root.toggleAttribute("data-x-enhanced-classic", options.classicStyle)
  updateTimeline()
}

applyPreferences()
preferences.subscribe(applyPreferences)
monkeyWindow.addEventListener("urlchange", updateTimeline)
GM_registerMenuCommand(copy.settings, openSettings)
