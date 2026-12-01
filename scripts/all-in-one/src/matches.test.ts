import { expect, it } from "vitest"
import { matchesPage } from "./matches"

it.each([
  ["https://*/*", "https://example.com:8443/", true],
  ["https://*/*", "http://example.com/", false],
  ["https://x.com/*", "https://x.com.evil.example/home", false],
  ["https://zhuanlan.zhihu.com/p/*", "https://zhuanlan.zhihu.com/p/123?from=home", true],
  ["https://zhuanlan.zhihu.com/p/*", "https://zhuanlan.zhihu.com/about", false],
  [
    "https://blog.csdn.net/*/article/details/*",
    "https://blog.csdn.net/me/article/details/123",
    true,
  ],
  ["https://blog.csdn.net/*/article/details/*", "https://blog.csdn.net/me", false],
] as const)("matches %s against %s", (pattern, href, expected) => {
  expect(matchesPage(pattern, new URL(href))).toBe(expected)
})
