import { GM_addStyle, GM_registerMenuCommand, monkeyWindow } from "$"
import { authorPresetKeys } from "./author-filter"
import { copy } from "./messages"
import pageCss from "./page.css?raw"
import { preferences } from "./preferences"
import { openSettings } from "./settings"
import { startTimeline } from "./timeline"

GM_addStyle(pageCss)
const updateTimeline = startTimeline(preferences.getState)

function applyPreferences(options = preferences.getState()) {
  const root = document.documentElement
  root.toggleAttribute("data-x-enhanced-hide-reposts", options.hideReposts)
  root.toggleAttribute("data-x-enhanced-hide-quotes", options.hideQuotes)
  root.toggleAttribute("data-x-enhanced-filter-authors", options.filterAuthors)
  root.toggleAttribute("data-x-enhanced-hide-grok", options.hideGrok)
  root.toggleAttribute("data-x-enhanced-hide-premium", options.hidePremium)
  root.toggleAttribute("data-x-enhanced-hide-suggestions", options.hideFollowSuggestions)
  root.toggleAttribute("data-x-enhanced-hide-views", options.hideViews)
  root.toggleAttribute("data-x-enhanced-hide-counts", options.hideEngagementCounts)
  root.toggleAttribute("data-x-enhanced-wide", options.wideTimeline)
  root.toggleAttribute("data-x-enhanced-classic", options.classicStyle)
}

applyPreferences()
updateTimeline()
preferences.subscribe((options, previous) => {
  applyPreferences(options)
  if (
    options.followingOnly !== previous.followingOnly ||
    options.hideReposts !== previous.hideReposts ||
    options.hideQuotes !== previous.hideQuotes ||
    options.hideFollowSuggestions !== previous.hideFollowSuggestions ||
    options.showExactTime !== previous.showExactTime ||
    options.filterAuthors !== previous.filterAuthors ||
    options.authorRules !== previous.authorRules ||
    authorPresetKeys.some((key) => options[key] !== previous[key])
  ) {
    updateTimeline()
  }
})
monkeyWindow.addEventListener("urlchange", updateTimeline)
GM_registerMenuCommand(copy.settings, openSettings)
