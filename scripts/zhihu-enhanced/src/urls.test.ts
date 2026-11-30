import { describe, expect, it } from "vitest"
import { normalizeKeyword } from "./keywords"
import { getExternalTarget, getProfilePath } from "./urls"

const wrap = (target: string) => `https://link.zhihu.com/?target=${encodeURIComponent(target)}`

describe("external link decoding", () => {
  it("preserves the destination query and fragment", () => {
    const target = "https://example.com/path?p=a%2Bb&next=%2Fbook#section"
    expect(getExternalTarget(wrap(target))).toBe(target)
    expect(getExternalTarget(wrap("http://example.com/"))).toBe("http://example.com/")
  })

  it("leaves ambiguous and unsupported wrappers untouched", () => {
    for (const value of [
      wrap("mailto:reader@example.com"),
      wrap("https://user@example.com/"),
      wrap("https://link.zhihu.com/"),
      wrap("//example.com/"),
      wrap("https://"),
      wrap("https://example.com/") + "&target=https%3A%2F%2Fexample.org",
      wrap("https://example.com/").replace("link.zhihu.com", "link.zhihu.com.example.org"),
      wrap("https://example.com/").replace("zhihu.com/?", "zhihu.com/signin?"),
    ]) {
      expect(getExternalTarget(value)).toBeUndefined()
    }
  })
})

describe("author profile and title normalization", () => {
  it("keys authors by profile path", () => {
    expect(getProfilePath("https://www.zhihu.com/people/example/?from=feed")).toBe(
      "/people/example",
    )
    expect(getProfilePath("//www.zhihu.com/org/example")).toBe("/org/example")
    expect(getProfilePath("/people/%e7%9f%a5")).toBe("/people/%E7%9F%A5")
    expect(getProfilePath("https://example.com/people/example")).toBeUndefined()
    expect(getProfilePath("https://www.zhihu.com/people/example/answers")).toBeUndefined()
  })

  it("normalizes case, width, and spacing for literal title matches", () => {
    expect(normalizeKeyword("  Ｔｙｐｅ\t Script　教程 ")).toBe("type script 教程")
    expect(normalizeKeyword("[Type]")).toBe("[type]")
  })
})
