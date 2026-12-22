import { storageKey } from "@userscripts/core/storage"
import { GM_addValueChangeListener, GM_getValue, GM_setValue } from "$"
import { create } from "zustand"
import { normalizeKeyword } from "./keywords"
import { getProfilePath } from "./urls"

export interface BlockedAuthor {
  path: string
  name: string
  id?: string
}

export const appearanceModes = ["system", "light", "dark"] as const
export type AppearanceMode = (typeof appearanceModes)[number]

interface Preferences {
  appearance: AppearanceMode
  wideLayout: boolean
  collapseOnBlankClick: boolean
  keywords: string[]
  authors: BlockedAuthor[]
}

export function resolveAppearanceMode(value: unknown): AppearanceMode {
  return value === "light" || value === "dark" ? value : "system"
}

function readKeywords(value: unknown): string[] {
  if (!Array.isArray(value)) return []

  return [
    ...new Map(
      value
        .filter((item): item is string => typeof item === "string" && item.trim() !== "")
        .map((item) => [normalizeKeyword(item), item.trim()]),
    ).values(),
  ]
}

function readAuthors(value: unknown): BlockedAuthor[] {
  if (!Array.isArray(value)) return []

  const authors = new Map<string, BlockedAuthor>()
  for (const item of value) {
    if (typeof item?.path !== "string" || typeof item.name !== "string") continue
    const path = getProfilePath(item.path)
    if (path) {
      authors.set(path, {
        path,
        name: item.name,
        id: typeof item.id === "string" && item.id ? item.id : undefined,
      })
    }
  }
  return [...authors.values()]
}

function sameKeywords(a: string[], b: string[]) {
  return a.length === b.length && a.every((item, index) => item === b[index])
}

function sameAuthors(a: BlockedAuthor[], b: BlockedAuthor[]) {
  return (
    a.length === b.length &&
    a.every((item, index) => {
      const other = b[index]
      return (
        other !== undefined &&
        item.path === other.path &&
        item.name === other.name &&
        item.id === other.id
      )
    })
  )
}

// Apply each change to the current stored list so concurrent tabs do not overwrite each other.
function updateList<T>(
  key: string,
  read: (value: unknown) => T[],
  update: (current: T[]) => T[],
  same: (a: T[], b: T[]) => boolean,
) {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const current = read(GM_getValue(key))
    const next = update(current)
    if (same(current, next)) return current
    GM_setValue(key, next)
    const stored = read(GM_getValue(key))
    if (same(stored, next)) return stored
  }
  return read(GM_getValue(key))
}

const keys = {
  appearance: storageKey("zhihu-enhanced", "appearance"),
  wideLayout: storageKey("zhihu-enhanced", "wideLayout"),
  collapseOnBlankClick: storageKey("zhihu-enhanced", "collapseOnBlankClick"),
  keywords: storageKey("zhihu-enhanced", "keywords"),
  authors: storageKey("zhihu-enhanced", "authors"),
} as const

export const usePreferences = create<Preferences>(() => ({
  appearance: resolveAppearanceMode(GM_getValue(keys.appearance)),
  wideLayout: GM_getValue(keys.wideLayout) !== false,
  collapseOnBlankClick: GM_getValue(keys.collapseOnBlankClick) === true,
  keywords: readKeywords(GM_getValue(keys.keywords)),
  authors: readAuthors(GM_getValue(keys.authors)),
}))

export function setAppearance(appearance: AppearanceMode) {
  GM_setValue(keys.appearance, appearance)
  usePreferences.setState({ appearance })
}

export function setWideLayout(wideLayout: boolean) {
  GM_setValue(keys.wideLayout, wideLayout)
  usePreferences.setState({ wideLayout })
}

export function setCollapseOnBlankClick(collapseOnBlankClick: boolean) {
  GM_setValue(keys.collapseOnBlankClick, collapseOnBlankClick)
  usePreferences.setState({ collapseOnBlankClick })
}

export function addKeyword(value: string) {
  const normalized = normalizeKeyword(value)
  if (!normalized) return

  const keywords = updateList(
    keys.keywords,
    readKeywords,
    (current) =>
      current.some((keyword) => normalizeKeyword(keyword) === normalized)
        ? current
        : [...current, value.trim()],
    sameKeywords,
  )
  usePreferences.setState({ keywords })
}

export function removeKeyword(value: string) {
  const keywords = updateList(
    keys.keywords,
    readKeywords,
    (current) => current.filter((keyword) => keyword !== value),
    sameKeywords,
  )
  usePreferences.setState({ keywords })
}

export function addAuthor(author: BlockedAuthor) {
  const authors = updateList(
    keys.authors,
    readAuthors,
    (current) => [...current.filter((item) => item.path !== author.path), author],
    sameAuthors,
  )
  usePreferences.setState({ authors })
}

export function removeAuthor(path: string) {
  const authors = updateList(
    keys.authors,
    readAuthors,
    (current) => current.filter((author) => author.path !== path),
    sameAuthors,
  )
  usePreferences.setState({ authors })
}

GM_addValueChangeListener(keys.appearance, (_key, _old, value, remote) => {
  if (remote) usePreferences.setState({ appearance: resolveAppearanceMode(value) })
})
GM_addValueChangeListener(keys.wideLayout, (_key, _old, value, remote) => {
  if (remote) usePreferences.setState({ wideLayout: value !== false })
})
GM_addValueChangeListener(keys.collapseOnBlankClick, (_key, _old, value, remote) => {
  if (remote) usePreferences.setState({ collapseOnBlankClick: value === true })
})
GM_addValueChangeListener(keys.keywords, (_key, _old, value, remote) => {
  if (remote) usePreferences.setState({ keywords: readKeywords(value) })
})
GM_addValueChangeListener(keys.authors, (_key, _old, value, remote) => {
  if (remote) usePreferences.setState({ authors: readAuthors(value) })
})
