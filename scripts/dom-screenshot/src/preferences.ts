import { GM_getValue, GM_setValue } from "$"
import { resolveLocale, type Locale } from "@userscripts/core/i18n"
import { create } from "zustand"
import type { Density } from "./capture"

interface Preferences {
  locale: Locale
  density: Density
  shortcut: boolean
  setLocale: (locale: Locale) => void
  setDensity: (density: Density) => void
  setShortcut: (shortcut: boolean) => void
}

export const usePreferences = create<Preferences>((set) => ({
  locale: resolveLocale(GM_getValue("locale")),
  density: GM_getValue("density") === 2 ? 2 : 1,
  shortcut: GM_getValue("shortcut") === true,
  setLocale: (locale) => {
    GM_setValue("locale", locale)
    set({ locale })
  },
  setDensity: (density) => {
    GM_setValue("density", density)
    set({ density })
  },
  setShortcut: (shortcut) => {
    GM_setValue("shortcut", shortcut)
    set({ shortcut })
  },
}))
