import { describe, expect, it } from "vitest"
import { qualityRank } from "./video"

describe("player quality labels", () => {
  it.each([
    ["8K", 4320],
    ["超清 4 k", 2160],
    ["高清 2K", 1440],
    ["蓝光 1080p 60帧", 1080],
    ["720", 720],
    ["流畅", 360],
  ] as const)("ranks %s by its explicit resolution before its quality name", (text, expected) => {
    expect(qualityRank(text)).toBe(expected)
  })

  it("skips automatic, unavailable, and unrecognized options even with a high resolution", () => {
    for (const text of [
      "智能 4K",
      "Auto",
      "省流",
      "登录享 1080P",
      "8K VIP",
      "付费 2K",
      "下载",
      "未知",
    ]) {
      expect(qualityRank(text)).toBe(0)
    }
  })
})
