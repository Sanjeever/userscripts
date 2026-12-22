import { describe, expect, it } from "vitest"
import { resolveLink } from "./links"

const page = "https://example.com/post"
const enabled = { unwrapRedirects: true, cleanTracking: true, pageOrigin: "https://example.com" }

function resolve(value: string, options: Partial<typeof enabled> = {}) {
  return resolveLink(value, page, { ...enabled, ...options })
}

describe("redirect unwrapping", () => {
  it("opens supported wrappers directly", () => {
    const target = "https://example.org/path?p=a%2Bb#part"
    expect(resolve(`https://link.zhihu.com/?target=${encodeURIComponent(target)}`)).toBe(target)
    expect(resolve(`https://www.google.com/url?q=${encodeURIComponent(target)}&sa=U`)).toBe(target)
    expect(resolve(`https://www.youtube.com/redirect?q=${encodeURIComponent(target)}`)).toBe(target)
    expect(resolve(`https://weibo.cn/sinaurl?u=${encodeURIComponent(target)}`)).toBe(target)
  })

  it("leaves ambiguous or unsupported redirects untouched", () => {
    const target = "https://example.org/"
    const wrapped = `https://link.zhihu.com/?target=${encodeURIComponent(target)}`
    for (const value of [
      `${wrapped}&target=${encodeURIComponent("https://example.net/")}`,
      `https://link.zhihu.com/?target=${encodeURIComponent("https://user@example.org/")}`,
      `https://link.zhihu.com/?target=${encodeURIComponent("mailto:reader@example.org")}`,
      `https://link.zhihu.com/?target=${encodeURIComponent("https://link.zhihu.com/other")}`,
      "https://link.zhihu.com/?target=//example.org/",
      "https://example.com/url?q=https%3A%2F%2Fexample.org%2F",
    ]) {
      expect(resolve(value)).toBeUndefined()
    }
  })
})

describe("tracking parameter cleanup", () => {
  it("removes known tracking parameters from external links", () => {
    expect(
      resolve("https://example.org/article?utm_source=feed&id=12&fbclid=abc&spm_id_from=1#top"),
    ).toBe("https://example.org/article?id=12#top")
  })

  it("skips same-origin links and keeps unrelated parameters", () => {
    expect(resolve("https://example.com/post?utm_source=feed")).toBeUndefined()
    expect(resolve("https://example.org/article?id=12&ref=home")).toBeUndefined()
  })

  it("cleans tracking parameters after unwrapping", () => {
    const target = "https://example.org/page?utm_medium=email&keep=1"
    expect(resolve(`https://link.csdn.net/?target=${encodeURIComponent(target)}`)).toBe(
      "https://example.org/page?keep=1",
    )
  })

  it("respects disabled options", () => {
    const target = "https://example.org/page?utm_source=feed"
    const wrapped = `https://link.zhihu.com/?target=${encodeURIComponent(target)}`
    expect(resolve(wrapped, { unwrapRedirects: false })).toBeUndefined()
    expect(resolve(target, { cleanTracking: false })).toBeUndefined()
  })
})
