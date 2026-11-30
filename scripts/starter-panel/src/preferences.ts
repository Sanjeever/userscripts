import { GM_getValue, GM_setValue } from "$"
import { resolveLocale, type Locale } from "@userscripts/core/i18n"
import { create } from "zustand"

interface Preferences {
  locale: Locale
  setLocale: (locale: Locale) => void
}

export const usePreferences = create<Preferences>((set) => ({
  locale: resolveLocale(GM_getValue("locale")),
  setLocale: (locale) => {
    GM_setValue("locale", locale)
    set({ locale })
  },
}))
