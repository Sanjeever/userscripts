import { describe, expect, it } from "vitest"
import { isLocale, resolveLocale } from "./i18n"

describe("resolveLocale", () => {
  it.each(["en", "zh-CN"])("retains the supported language %s", (locale) => {
    expect(resolveLocale(locale)).toBe(locale)
  })

  it.each([undefined, "fr", "toString", { locale: "zh-CN" }])(
    "falls back to English for %j",
    (locale) => {
      expect(isLocale(locale)).toBe(false)
      expect(resolveLocale(locale)).toBe("en")
    },
  )
})
