import { afterEach, describe, expect, it, vi } from "vitest"

const storage = vi.hoisted(() => new Map<string, unknown>())
vi.mock("$", () => ({
  GM_getValue: (key: string, fallback?: unknown) =>
    storage.has(key) ? storage.get(key) : fallback,
  GM_setValue: (key: string, value: unknown) => storage.set(key, value),
}))

// The package ID is supplied by Vite and the store reads preferences at module startup.
function loadPreferences(id = "douyin-evolved") {
  vi.resetModules()
  vi.stubGlobal("__USERSCRIPT_ID__", id)
  return import("./preferences")
}

afterEach(() => {
  storage.clear()
  vi.unstubAllGlobals()
})

describe("Douyin preferences", () => {
  it("starts with blocking disabled and only the shopping cart hidden", async () => {
    const { preferences } = await loadPreferences()
    expect(preferences.getState()).toEqual({
      locale: "en",
      collapsed: false,
      styled: true,
      hideFiling: false,
      hideRightRail: false,
      quickBlock: false,
      skipAds: true,
      highestQuality: true,
      holdSpeed: 2,
      hiddenEntries: new Set(["shoppingCart"]),
      liveHidden: new Set(),
    })
  })

  it("falls back to safe defaults and discards unknown or malformed entries", async () => {
    storage.set("locale", "zh-TW")
    storage.set("quickBlock", "true")
    storage.set("skipAds", 0)
    storage.set("holdSpeed", 8)
    storage.set("hiddenEntries", ["live", "live", "oldEntry", 1])
    storage.set("liveHidden", "chat")
    const { preferences } = await loadPreferences()
    expect(preferences.getState()).toMatchObject({
      locale: "en",
      quickBlock: false,
      skipAds: true,
      holdSpeed: 2,
      hiddenEntries: new Set(["live", "shoppingCart"]),
      liveHidden: new Set(),
    })
  })

  it("distinguishes an explicit zero speed from invalid values that coerce to zero", async () => {
    for (const value of [null, false, "", []]) {
      storage.set("holdSpeed", value)
      expect((await loadPreferences()).preferences.getState().holdSpeed).toBe(2)
    }
    storage.set("holdSpeed", "0")
    expect((await loadPreferences()).preferences.getState().holdSpeed).toBe(0)
  })

  it("reads standalone settings and saves the shopping cart opt-in separately", async () => {
    storage.set("locale", "zh-CN")
    storage.set("holdSpeed", "2.5")
    storage.set("hiddenEntries", ["client"])
    storage.set("showShoppingCart", true)
    storage.set("liveHidden", ["chat", "oldEntry"])
    const { preferences, setVisibility } = await loadPreferences()
    expect(preferences.getState()).toMatchObject({
      locale: "zh-CN",
      holdSpeed: 2.5,
      hiddenEntries: new Set(["client"]),
      liveHidden: new Set(["chat"]),
    })
    setVisibility("hiddenEntries", ["gameTag", "shoppingCart"], false)
    expect(storage.get("hiddenEntries")).toEqual(["client", "gameTag"])
    expect(storage.get("showShoppingCart")).toBe(false)
    const reloaded = await loadPreferences()
    expect(reloaded.preferences.getState().hiddenEntries).toEqual(
      new Set(["client", "gameTag", "shoppingCart"]),
    )
    reloaded.setVisibility("hiddenEntries", ["shoppingCart"], true)
    expect(storage.get("showShoppingCart")).toBe(true)
  })

  it("isolates bundled storage from standalone preferences and other scripts", async () => {
    const standalone = await loadPreferences()
    standalone.setPreference("skipAds", false)
    standalone.setPreference("locale", "zh-CN")
    const bundled = await loadPreferences("all-in-one")
    expect(bundled.preferences.getState()).toMatchObject({ skipAds: true, locale: "en" })
    bundled.setPreference("holdSpeed", 0)
    bundled.setVisibility("liveHidden", ["tray"], false)
    bundled.setVisibility("hiddenEntries", ["shoppingCart"], true)
    expect(storage.get("douyin-evolved:holdSpeed")).toBe(0)
    expect(storage.get("douyin-evolved:liveHidden")).toEqual(["tray"])
    expect(storage.get("douyin-evolved:showShoppingCart")).toBe(true)
    expect((await loadPreferences("all-in-one")).preferences.getState().holdSpeed).toBe(0)
    expect((await loadPreferences()).preferences.getState()).toMatchObject({
      skipAds: false,
      locale: "zh-CN",
      holdSpeed: 2,
      liveHidden: new Set(),
      hiddenEntries: new Set(["shoppingCart"]),
    })
  })
})
