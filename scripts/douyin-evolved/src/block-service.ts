const origin = "https://www.douyin.com"
const profilePath = "/aweme/v1/web/user/profile/other/"
const blockPath = "/aweme/v1/web/user/block/"

export function profileURL(href: string | null) {
  if (!href) return
  try {
    const url = new URL(href, origin)
    const path = url.pathname.replace(/\/$/, "")
    if (url.origin === origin && /^\/user\/[\w-]+$/.test(path) && path !== "/user/self") {
      return origin + path
    }
  } catch {
    // A malformed profile link is not a usable identity.
  }
}

interface UserResponse {
  status_code?: number
  status_msg?: unknown
  user?: {
    uid?: unknown
    sec_uid?: unknown
    is_block?: unknown
    follow_status?: unknown
  }
  block_status?: number
}

interface UserService {
  profile(secUid: string): Promise<UserResponse>
  block(uid: string, secUid: string, blockType: 1, source: 0): Promise<UserResponse>
}

interface ModuleLoader {
  (id: number): { et?: UserService["profile"]; Ox?: UserService["block"] }
  m?: Record<number, unknown>
}

type Page = Pick<Window, "fetch"> & { webpackChunkdouyin_web?: unknown }

function nativeUserService(page: Page) {
  // Douyin can change both the module ID and its exports. Check the paths before using them.
  try {
    const chunks = page.webpackChunkdouyin_web
    if (!Array.isArray(chunks)) return
    let load: ModuleLoader | undefined
    chunks.push([
      ["dye-user-service"],
      {},
      (require: ModuleLoader) => {
        load = require
      },
    ])
    if (!load || (load.m && !String(load.m[651926]).includes(blockPath))) return
    const { et: profile, Ox: block } = load(651926)
    if (
      typeof profile === "function" &&
      String(profile).includes(profilePath) &&
      typeof block === "function" &&
      String(block).includes(blockPath)
    )
      return { profile, block }
  } catch {
    // Fall back to same-origin requests before any account action has started.
  }
}

export function createUserService(page: Page): UserService {
  async function request(
    path: string,
    params: Record<string, string>,
    body?: Record<string, string>,
  ) {
    const query = new URLSearchParams({
      device_platform: "webapp",
      aid: "6383",
      channel: "channel_pc_web",
      ...params,
    })
    const response = await page.fetch(origin + path + "?" + query, {
      credentials: "same-origin",
      mode: "same-origin",
      redirect: "error",
      ...(body && {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded; charset=UTF-8" },
        body: new URLSearchParams(body).toString(),
      }),
    })
    if (!response.ok) throw new Error("Douyin request failed")
    return response.json() as Promise<UserResponse>
  }

  return (
    nativeUserService(page) ?? {
      profile: (secUid) => request(profilePath, { source: "channel_pc_web", sec_user_id: secUid }),
      block: (uid, secUid) =>
        request(
          blockPath,
          {},
          {
            user_id: uid,
            sec_user_id: secUid,
            block_type: "1",
            source: "0",
          },
        ),
    }
  )
}

async function waitForResult(request: Promise<UserResponse>) {
  let timer: ReturnType<typeof setTimeout> | undefined
  try {
    const timeout = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("Douyin request timed out")), 12000)
    })
    return await Promise.race([request, timeout])
  } finally {
    clearTimeout(timer)
  }
}

export type BlockStatus =
  | "invalidIdentity"
  | "alreadyBlocked"
  | "changed"
  | "following"
  | "unknownFollowStatus"
  | "success"
  | "failed"
  | "profileFailed"
  | "unconfirmed"

function failure(result: UserResponse) {
  const message = result?.status_msg
  return {
    status: "failed" as const,
    reason: typeof message === "string" ? message.trim().slice(0, 100) : "",
  }
}

export async function blockAuthor(
  service: UserService,
  secUid: string,
  recheck: () => "changed" | "following" | "ready",
): Promise<{ status: BlockStatus; reason?: string }> {
  let submitted = false
  try {
    const profile = await waitForResult(service.profile(secUid))
    if (profile?.status_code !== 0) return failure(profile)
    const user = profile.user
    // Large numeric IDs must arrive as strings to be safe to send back.
    const uid = user?.uid
    if (
      user?.sec_uid !== secUid ||
      !(typeof uid === "string" || Number.isSafeInteger(uid)) ||
      !/^[1-9]\d*$/.test(String(uid))
    )
      return { status: "invalidIdentity" }
    if (user.is_block === true || user.is_block === 1 || user.is_block === "1") {
      return { status: "alreadyBlocked" }
    }
    const current = recheck()
    if (current === "changed") return { status: current }
    const follow = user.follow_status
    if (
      current === "following" ||
      follow === 1 ||
      follow === 2 ||
      follow === "1" ||
      follow === "2"
    ) {
      return { status: "following" }
    }
    if (follow !== 0 && follow !== "0") return { status: "unknownFollowStatus" }
    submitted = true
    const result = await waitForResult(service.block(String(uid), secUid, 1, 0))
    if (typeof result?.status_code !== "number") return { status: "unconfirmed" }
    if (result.status_code !== 0) return failure(result)
    return { status: result.block_status === 1 ? "success" : "unconfirmed" }
  } catch {
    // A timeout after submission does not mean the block failed. Never submit twice.
    return { status: submitted ? "unconfirmed" : "profileFailed" }
  }
}
