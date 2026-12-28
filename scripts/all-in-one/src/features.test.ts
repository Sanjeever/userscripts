import { scope as douyin } from "@userscripts/douyin-evolved/scope"
import { expect, it } from "vitest"
import { features } from "./features"
import { matchesPage } from "./matches"

it("loads Douyin Evolved at document start on top-level Douyin pages only", () => {
  const entries = features.filter(({ scope }) => scope === douyin)
  expect(entries).toHaveLength(1)
  const { scope } = entries[0]!
  expect(scope.runAt).toBe("document-start")
  expect(scope.allFrames).toBeFalsy()
  const matches = (url: string) => scope.match.some((pattern) => matchesPage(pattern, new URL(url)))
  expect(matches("https://www.douyin.com/?recommend=1")).toBe(true)
  expect(matches("https://live.douyin.com/123456")).toBe(true)
  expect(matches("http://www.douyin.com/")).toBe(false)
  expect(matches("https://www.douyin.com.example.org/")).toBe(false)
  expect(matches("https://www.tiktok.com/")).toBe(false)
})
