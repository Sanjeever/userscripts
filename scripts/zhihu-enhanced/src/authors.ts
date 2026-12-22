import { GM_xmlhttpRequest } from "$"
import type { BlockedAuthor } from "./preferences"
import { zhihuSelectors } from "./site"
import { getProfilePath } from "./urls"

interface Member {
  id?: unknown
  name?: unknown
  urlToken?: unknown
}

interface InitialData {
  initialState?: { entities?: { users?: Record<string, Member> } }
}

export function readSiteJson<T>(value: string | null): T | undefined {
  if (!value) return
  try {
    return JSON.parse(value) as T
  } catch {
    return
  }
}

export function getProfile(doc: Document, path: string): BlockedAuthor | undefined {
  const data = readSiteJson<InitialData>(
    doc.querySelector(zhihuSelectors.initialData)?.textContent ?? null,
  )
  const member = Object.values(data?.initialState?.entities?.users ?? {}).find(
    (user) =>
      typeof user?.urlToken === "string" &&
      getProfilePath(
        `${path.slice(0, path.lastIndexOf("/") + 1)}${encodeURIComponent(user.urlToken)}`,
      ) === path,
  )

  const heading = doc.querySelector(zhihuSelectors.profileName)?.textContent?.trim()
  const name = typeof member?.name === "string" ? member.name : heading
  if (name && typeof member?.id === "string" && member.id) {
    return { path, name, id: member.id }
  }
}

export function loadProfile(path: string): Promise<BlockedAuthor | undefined> {
  return new Promise((resolve) => {
    GM_xmlhttpRequest({
      method: "GET",
      url: `https://www.zhihu.com${path}`,
      timeout: 8000,
      onload(response) {
        if (response.status !== 200 || getProfilePath(response.finalUrl) !== path) {
          resolve(undefined)
          return
        }
        const doc = new DOMParser().parseFromString(response.responseText, "text/html")
        resolve(getProfile(doc, path))
      },
      onabort: () => resolve(undefined),
      onerror: () => resolve(undefined),
      ontimeout: () => resolve(undefined),
    })
  })
}
