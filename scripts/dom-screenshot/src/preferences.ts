import { storageKey } from "@userscripts/core/storage"
import { GM_getValue, GM_setValue } from "$"
import { resolveLocale, type Locale } from "@userscripts/core/i18n"
import { create } from "zustand"
import type { Density } from "./capture"

const localeKey = storageKey("dom-screenshot", "locale")
const densityKey = storageKey("dom-screenshot", "density")
const shortcutKey = storageKey("dom-screenshot", "shortcut")
interface Preferences {
  locale: Locale
  density: Density
  shortcut: boolean
  setLocale: (locale: Locale) => void
  setDensity: (density: Density) => void
  setShortcut: (shortcut: boolean) => void
}

export const usePreferences = create<Preferences>((set) => ({
  locale: resolveLocale(GM_getValue(localeKey)),
  density: GM_getValue(densityKey) === 2 ? 2 : 1,
  shortcut: GM_getValue(shortcutKey) === true,
  setLocale: (locale) => {
    GM_setValue(localeKey, locale)
    set({ locale })
  },
  setDensity: (density) => {
    GM_setValue(densityKey, density)
    set({ density })
  },
  setShortcut: (shortcut) => {
    GM_setValue(shortcutKey, shortcut)
    set({ shortcut })
  },
}))
