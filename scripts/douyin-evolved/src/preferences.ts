import { resolveLocale, type Locale } from "@userscripts/core/i18n"
import { storageKey } from "@userscripts/core/storage"
import { GM_getValue, GM_setValue } from "$"
import { createStore } from "zustand/vanilla"

export const entryGroups = {
  navigation: ["featured", "ai", "live", "cinema", "drama", "games"],
  tools: ["more", "help", "feedback"],
  header: ["recharge", "client", "wallpaper"],
  comments: ["commentAi", "related"],
  video: ["gameTag", "shoppingCart", "recognize"],
} as const
export const liveEntries = ["activities", "tray", "bar", "chat"] as const
export const holdRates = [0, 1.5, 2, 2.5, 3, 4]

const defaults = {
  collapsed: false,
  styled: true,
  hideFiling: false,
  hideRightRail: false,
  quickBlock: false,
  skipAds: true,
  highestQuality: true,
}

export type Toggle = keyof typeof defaults
type Preferences = typeof defaults & {
  locale: Locale
  holdSpeed: number
  hiddenEntries: ReadonlySet<string>
  liveHidden: ReadonlySet<string>
}

const keyFor = (key: string) => storageKey("douyin-evolved", key)
function readHidden(key: string, allowed: readonly string[]) {
  const value: unknown = GM_getValue(keyFor(key))
  return new Set<string>(Array.isArray(value) ? allowed.filter((name) => value.includes(name)) : [])
}

export const preferences = createStore<Preferences>(() => {
  const saved = { ...defaults }
  for (const key of Object.keys(defaults) as Toggle[]) {
    const value: unknown = GM_getValue(keyFor(key))
    if (typeof value === "boolean") saved[key] = value
  }
  const rate: unknown = GM_getValue(keyFor("holdSpeed"), 2)
  const holdSpeed = holdRates.find((value) => rate === value || rate === String(value)) ?? 2
  const hiddenEntries = readHidden("hiddenEntries", Object.values(entryGroups).flat())
  // The original standalone script stored an explicit opt-in for the shopping cart.
  if (GM_getValue(keyFor("showShoppingCart")) !== true) hiddenEntries.add("shoppingCart")
  return {
    ...saved,
    locale: resolveLocale(GM_getValue(keyFor("locale"))),
    holdSpeed,
    hiddenEntries,
    liveHidden: readHidden("liveHidden", liveEntries),
  }
})

export function setPreference<K extends Toggle | "locale" | "holdSpeed">(
  key: K,
  value: Preferences[K],
) {
  GM_setValue(keyFor(key), value)
  preferences.setState({ [key]: value })
}

export function setVisibility(
  key: "hiddenEntries" | "liveHidden",
  names: readonly string[],
  show: boolean,
) {
  const hidden = new Set(preferences.getState()[key])
  for (const name of names) {
    if (show) hidden.delete(name)
    else hidden.add(name)
  }
  if (key === "hiddenEntries") {
    GM_setValue(keyFor("showShoppingCart"), !hidden.has("shoppingCart"))
    GM_setValue(
      keyFor(key),
      [...hidden].filter((name) => name !== "shoppingCart"),
    )
  } else {
    GM_setValue(keyFor(key), [...hidden])
  }
  preferences.setState({ [key]: hidden })
}
