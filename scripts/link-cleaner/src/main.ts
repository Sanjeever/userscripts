import { GM_registerMenuCommand, GM_unregisterMenuCommand } from "$"
import { startEnhancer } from "./enhance"
import { messages } from "./messages"
import {
  preferences,
  setLocale,
  setOption,
  type PreferenceKey,
  type Preferences,
} from "./preferences"

const isTopFrame = window.self === window.top
const optionKeys: PreferenceKey[] = ["enabled", "unwrapRedirects", "cleanTracking"]
let menuIds: ReturnType<typeof GM_registerMenuCommand>[] = []

const enhancer = startEnhancer(preferences.getState)

function renderMenu() {
  const state = preferences.getState()
  const copy = messages[state.locale]
  for (const id of menuIds) GM_unregisterMenuCommand(id)

  menuIds = optionKeys.map((key) =>
    GM_registerMenuCommand(state[key] ? `✓ ${copy[key]}` : copy[key], () => {
      setOption(key, !preferences.getState()[key])
    }),
  )
  menuIds.push(
    GM_registerMenuCommand(copy.switchLanguage, () => {
      setLocale(preferences.getState().locale === "en" ? "zh-CN" : "en")
    }),
  )
}

function start() {
  enhancer.update()
  if (isTopFrame) renderMenu()
}

if (document.documentElement) start()
else document.addEventListener("DOMContentLoaded", start, { once: true })

preferences.subscribe((state: Preferences, previous: Preferences) => {
  const optionsChanged = optionKeys.some((key) => state[key] !== previous[key])
  if (optionsChanged) enhancer.update()
  if (isTopFrame && (optionsChanged || state.locale !== previous.locale)) renderMenu()
})
