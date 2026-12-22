import { storageKey } from "@userscripts/core/storage"
import { GM_addValueChangeListener, GM_getValue, GM_setValue } from "$"
import { createStore } from "zustand/vanilla"

export const defaults = {
  followingOnly: true,
  hideReposts: true,
  hideQuotes: true,
  filterAuthors: false,
  authorPresetMtf: false,
  authorPresetTransWoman: false,
  authorPresetChinese: false,
  authorPresetTransFlag: false,
  hideGrok: true,
  hidePremium: true,
  hideFollowSuggestions: true,
  hideViews: true,
  hideEngagementCounts: false,
  wideTimeline: true,
  classicStyle: false,
  showExactTime: true,
}

export type Preferences = typeof defaults & { authorRules: string }
export type PreferenceKey = keyof typeof defaults
const keys = Object.keys(defaults) as PreferenceKey[]

const preferenceKey = (key: string) => storageKey("x-enhanced", key)

function readPreference(key: PreferenceKey, value: unknown) {
  return typeof value === "boolean" ? value : defaults[key]
}

function readAuthorRules(value: unknown) {
  return typeof value === "string" ? value : ""
}

export const preferences = createStore<Preferences>(() => {
  const saved = { ...defaults }
  for (const key of keys) saved[key] = readPreference(key, GM_getValue(preferenceKey(key)))
  return { ...saved, authorRules: readAuthorRules(GM_getValue(preferenceKey("authorRules"))) }
})

export function setPreference(key: PreferenceKey, enabled: boolean) {
  GM_setValue(preferenceKey(key), enabled)
  preferences.setState({ [key]: enabled })
}

export function setAuthorRules(authorRules: string) {
  GM_setValue(preferenceKey("authorRules"), authorRules)
  preferences.setState({ authorRules })
}

for (const key of keys) {
  GM_addValueChangeListener(preferenceKey(key), (_key, _old, value, remote) => {
    if (remote) preferences.setState({ [key]: readPreference(key, value) })
  })
}

GM_addValueChangeListener(preferenceKey("authorRules"), (_key, _old, value, remote) => {
  if (remote) preferences.setState({ authorRules: readAuthorRules(value) })
})
