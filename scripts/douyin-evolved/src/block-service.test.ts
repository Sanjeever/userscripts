import { describe, expect, it, vi } from "vitest"
import { blockAuthor, createUserService, profileURL } from "./block-service"

const secUid = "example-1"
const user = { uid: "9007199254740993", sec_uid: secUid, follow_status: 0, is_block: 0 }
const ready = () => "ready" as const

describe("quick block", () => {
  it("only accepts profile links on the Douyin main site", () => {
    expect(profileURL("/user/example-1/?source=video")).toBe(
      "https://www.douyin.com/user/example-1",
    )
    for (const link of [
      null,
      "/user/self",
      "/user/",
      "/user/profile/video",
      "//other.example/user/test",
      "https://www.douyin.com.example/user/test",
      "http://www.douyin.com/user/test",
    ]) {
      expect(profileURL(link)).toBeUndefined()
    }
  })

  it.each([
    [{ sec_uid: "someone-else" }, "invalidIdentity"],
    [{ uid: Number.MAX_SAFE_INTEGER + 1 }, "invalidIdentity"],
    [{ uid: "-1" }, "invalidIdentity"],
    [{ is_block: true }, "alreadyBlocked"],
    [{ is_block: 1 }, "alreadyBlocked"],
    [{ is_block: "1" }, "alreadyBlocked"],
    [{ follow_status: 1 }, "following"],
    [{ follow_status: "2" }, "following"],
    [{ follow_status: undefined }, "unknownFollowStatus"],
    [{ follow_status: null }, "unknownFollowStatus"],
    [{ follow_status: "" }, "unknownFollowStatus"],
    [{ follow_status: 3 }, "unknownFollowStatus"],
  ] as const)("does not submit when the profile reports %j", async (overrides, status) => {
    const profile = async () => ({ status_code: 0, user: { ...user, ...overrides } })
    const block = vi.fn()
    expect(await blockAuthor({ profile, block }, secUid, ready)).toEqual({ status })
    expect(block).not.toHaveBeenCalled()
  })

  it.each(["changed", "following"] as const)(
    "rechecks the visible author after a profile lookup (%s)",
    async (status) => {
      const profile = async () => ({ status_code: 0, user })
      const block = vi.fn()
      expect(await blockAuthor({ profile, block }, secUid, () => status)).toEqual({ status })
      expect(block).not.toHaveBeenCalled()
    },
  )

  it("preserves a large user ID and submits a single same-origin request after verifying the profile", async () => {
    const fetch = vi
      .fn<Window["fetch"]>()
      .mockResolvedValueOnce(Response.json({ status_code: 0, user }))
      .mockResolvedValueOnce(Response.json({ status_code: 0, block_status: 1 }))
    const result = await blockAuthor(createUserService({ fetch }), secUid, ready)
    expect(result.status).toBe("success")
    expect(fetch).toHaveBeenCalledTimes(2)
    expect(fetch).toHaveBeenNthCalledWith(
      2,
      expect.stringMatching(/^https:\/\/www\.douyin\.com\/aweme\/v1\/web\/user\/block\/\?/),
      expect.objectContaining({
        credentials: "same-origin",
        mode: "same-origin",
        redirect: "error",
        method: "POST",
        body: `user_id=${user.uid}&sec_user_id=${secUid}&block_type=1&source=0`,
      }),
    )
  })

  it("requires an explicit success status and never retries an uncertain request", async () => {
    const profile = async () => ({ status_code: 0, user: { ...user, follow_status: "0" } })
    const block = vi
      .fn()
      .mockResolvedValueOnce({ status_code: 0 })
      .mockRejectedValueOnce(new Error("Connection closed"))
    expect((await blockAuthor({ profile, block }, secUid, ready)).status).toBe("unconfirmed")
    expect(block).toHaveBeenCalledTimes(1)
    expect((await blockAuthor({ profile, block }, secUid, ready)).status).toBe("unconfirmed")
    expect(block).toHaveBeenCalledTimes(2)
  })

  it("does not submit after a profile lookup times out, even if it later succeeds", async () => {
    vi.useFakeTimers()
    try {
      const profile = () =>
        new Promise<{ status_code: number; user: typeof user }>((resolve) =>
          setTimeout(() => resolve({ status_code: 0, user }), 13000),
        )
      const block = vi.fn()
      const result = blockAuthor({ profile, block }, secUid, ready)
      await vi.advanceTimersByTimeAsync(13000)
      expect((await result).status).toBe("profileFailed")
      expect(block).not.toHaveBeenCalled()
    } finally {
      vi.useRealTimers()
    }
  })
})
