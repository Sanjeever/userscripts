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
export type PreferenceKey = keyof Preferences
const keys = Object.keys(defaults) as PreferenceKey[]

function readPreference(key: PreferenceKey, value: unknown) {
  return typeof value === "boolean" ? value : defaults[key]
}

export const preferences = createStore<Preferences>(() => {
  const saved = { ...defaults }
  for (const key of keys) saved[key] = readPreference(key, GM_getValue(key))
  return saved
})

export function setPreference(key: PreferenceKey, enabled: boolean) {
  GM_setValue(key, enabled)
  preferences.setState({ [key]: enabled })
}

for (const key of keys) {
  GM_addValueChangeListener(key, (_key, _old, value, remote) => {
    if (remote) preferences.setState({ [key]: readPreference(key, value) })
  })
}
