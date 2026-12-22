import { resolveLocale, type Locale } from "@userscripts/core/i18n"
import { storageKey } from "@userscripts/core/storage"
import { GM_addValueChangeListener, GM_getValue, GM_setValue } from "$"
import { createStore } from "zustand/vanilla"

const keys = {
  enabled: storageKey("copy-unlock", "enabled"),
  locale: storageKey("copy-unlock", "locale"),
} as const

export const preferences = createStore(() => ({
  enabled: GM_getValue(keys.enabled) !== false,
  locale: resolveLocale(GM_getValue(keys.locale)),
}))

export function setEnabled(enabled: boolean) {
  GM_setValue(keys.enabled, enabled)
  preferences.setState({ enabled })
}

export function setLocale(locale: Locale) {
  GM_setValue(keys.locale, locale)
  preferences.setState({ locale })
}

GM_addValueChangeListener(keys.enabled, (_key, _old, value, remote) => {
  if (remote) preferences.setState({ enabled: value !== false })
})

GM_addValueChangeListener(keys.locale, (_key, _old, value, remote) => {
  if (remote) preferences.setState({ locale: resolveLocale(value) })
})
