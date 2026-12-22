import { resolveLocale, type Locale } from "@userscripts/core/i18n"
import { storageKey } from "@userscripts/core/storage"
import { GM_addValueChangeListener, GM_getValue, GM_setValue } from "$"
import { createStore } from "zustand/vanilla"

export const defaults = {
  enabled: true,
  unwrapRedirects: true,
  cleanTracking: true,
}

export type PreferenceKey = keyof typeof defaults

export interface Preferences extends Record<PreferenceKey, boolean> {
  locale: Locale
}

const keys = {
  enabled: storageKey("link-cleaner", "enabled"),
  unwrapRedirects: storageKey("link-cleaner", "unwrapRedirects"),
  cleanTracking: storageKey("link-cleaner", "cleanTracking"),
  locale: storageKey("link-cleaner", "locale"),
} as const

const optionKeys: PreferenceKey[] = ["enabled", "unwrapRedirects", "cleanTracking"]

export function readPreference(key: PreferenceKey, value: unknown) {
  return typeof value === "boolean" ? value : defaults[key]
}

export const preferences = createStore<Preferences>(() => ({
  enabled: readPreference("enabled", GM_getValue(keys.enabled)),
  unwrapRedirects: readPreference("unwrapRedirects", GM_getValue(keys.unwrapRedirects)),
  cleanTracking: readPreference("cleanTracking", GM_getValue(keys.cleanTracking)),
  locale: resolveLocale(GM_getValue(keys.locale)),
}))

export function setOption(key: PreferenceKey, value: boolean) {
  GM_setValue(keys[key], value)
  preferences.setState({ [key]: value })
}

export function setLocale(locale: Locale) {
  GM_setValue(keys.locale, locale)
  preferences.setState({ locale })
}

for (const key of optionKeys) {
  GM_addValueChangeListener(keys[key], (_key, _old, value, remote) => {
    if (remote) preferences.setState({ [key]: readPreference(key, value) })
  })
}

GM_addValueChangeListener(keys.locale, (_key, _old, value, remote) => {
  if (remote) preferences.setState({ locale: resolveLocale(value) })
})
