import { describe, expect, it } from "vitest"
import { createAuthorMatcher, parseAuthorRules } from "./author-filter"

const options = {
  filterAuthors: true,
  authorRules: "",
  authorPresetMtf: false,
  authorPresetTransWoman: false,
  authorPresetChinese: false,
  authorPresetTransFlag: false,
}

describe("author filtering", () => {
  it("stays inactive without enabled rules", () => {
    expect(createAuthorMatcher(options)).toBeUndefined()
    expect(
      createAuthorMatcher({ ...options, filterAuthors: false, authorPresetMtf: true }),
    ).toBeUndefined()
  })

  it("validates handles and deduplicates normalized rules", () => {
    expect(parseAuthorRules(" ＠Example\r\n@example\r\n@not a handle\n Reader  [x] \n\n")).toEqual({
      handles: new Set(["example"]),
      keywords: new Set(["reader [x]"]),
      invalidHandle: true,
    })
  })

  it("matches exact handles and literal display name substrings", () => {
    const matches = createAuthorMatcher({ ...options, authorRules: "@Example\nReader [x]" })!
    expect(matches({ handle: "EXAMPLE", displayName: "" })).toBe(true)
    expect(matches({ handle: "example2", displayName: "@Example" })).toBe(false)
    expect(matches({ handle: "another", displayName: "Ｒｅａｄｅｒ　[x] (work)" })).toBe(true)
    expect(matches({ handle: "another", displayName: "Reader x" })).toBe(false)
  })

  it("matches enabled presets independently on the display name", () => {
    const author = (displayName: string) => ({ handle: "mtf", displayName })
    const matchesMtf = createAuthorMatcher({ ...options, authorPresetMtf: true })!
    const matchesTransWoman = createAuthorMatcher({ ...options, authorPresetTransWoman: true })!
    const matchesChinese = createAuthorMatcher({ ...options, authorPresetChinese: true })!
    const matchesFlag = createAuthorMatcher({ ...options, authorPresetTransFlag: true })!

    expect(matchesMtf(author("Reader (ＭＴＦ)"))).toBe(true)
    expect(matchesMtf(author("Reader | Male-to-female"))).toBe(true)
    expect(matchesMtf(author("MTF2"))).toBe(false)
    expect(matchesMtf(author("Reader 🏳️‍⚧️"))).toBe(false)
    expect(matchesTransWoman(author("Reader | Trans woman"))).toBe(true)
    expect(matchesChinese(author("讀者（跨性別女性）"))).toBe(true)
    expect(matchesFlag(author("Reader 🏳️‍⚧️"))).toBe(true)
    expect(matchesFlag(author("Reader 🏳‍⚧"))).toBe(true)
    expect(matchesFlag(author("Reader 🏳️‍🌈"))).toBe(false)
  })
})
