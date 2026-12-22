import { describe, expect, it } from "vitest"
import { formatPostMarkdown } from "./post-markdown"

describe("post markdown", () => {
  it("includes the author, date, text, and source link", () => {
    expect(
      formatPostMarkdown({
        displayName: "Alice",
        handle: "alice",
        date: "Jan 2, 2026, 3:04 AM",
        text: "First paragraph\n\nSecond paragraph",
        url: "https://x.com/alice/status/123",
      }),
    ).toBe(
      "**Alice** (@alice) · Jan 2, 2026, 3:04 AM\n\nFirst paragraph\n\nSecond paragraph\n\nhttps://x.com/alice/status/123\n",
    )
  })

  it("omits missing parts", () => {
    expect(
      formatPostMarkdown({
        displayName: "",
        handle: "bob",
        text: "",
        url: "https://x.com/bob/status/456",
      }),
    ).toBe("**@bob**\n\nhttps://x.com/bob/status/456\n")
  })
})
