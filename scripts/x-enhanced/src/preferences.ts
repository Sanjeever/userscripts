import { GM_addValueChangeListener, GM_getValue, GM_setValue } from "$"
import { createStore } from "zustand/vanilla"

export const defaults = {
  followingOnly: true,
  hideReposts: true,
  hideQuotes: true,
  hideGrok: true,
  hidePremium: true,
  hideFollowSuggestions: true,
  hideViews: true,
  hideEngagementCounts: true,
  wideTimeline: true,
  classicStyle: false,
}

export type Preferences = typeof defaults
type PreferenceKey = keyof Preferences
const keys = Object.keys(defaults) as PreferenceKey[]
const storageKey = "preferences"

function readPreferences(value: unknown): Preferences {
  const preferences = { ...defaults }
  if (!value || typeof value !== "object") return preferences

  const saved = value as Partial<Preferences>
  for (const key of keys) {
    if (typeof saved[key] === "boolean") preferences[key] = saved[key]
  }
  return preferences
}

export const preferences = createStore<Preferences>(() => readPreferences(GM_getValue(storageKey)))

export function setPreference(key: PreferenceKey, enabled: boolean) {
  const next = { ...readPreferences(GM_getValue(storageKey)), [key]: enabled }
  GM_setValue(storageKey, next)
  preferences.setState(next)
}

GM_addValueChangeListener(storageKey, (_key, _old, value, remote) => {
  if (remote) preferences.setState(readPreferences(value))
})
