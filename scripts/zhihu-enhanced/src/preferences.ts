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
  const keywords = readKeywords(GM_getValue(keys.keywords))
  const normalized = normalizeKeyword(value)
  if (!normalized || keywords.some((keyword) => normalizeKeyword(keyword) === normalized)) return

  const next = [...keywords, value.trim()]
  GM_setValue(keys.keywords, next)
  usePreferences.setState({ keywords: next })
}

export function removeKeyword(value: string) {
  const next = readKeywords(GM_getValue(keys.keywords)).filter((keyword) => keyword !== value)
  GM_setValue(keys.keywords, next)
  usePreferences.setState({ keywords: next })
}

export function addAuthor(author: BlockedAuthor) {
  const authors = readAuthors(GM_getValue(keys.authors))
  const next = [...authors.filter((item) => item.path !== author.path), author]
  GM_setValue(keys.authors, next)
  usePreferences.setState({ authors: next })
}

export function removeAuthor(path: string) {
  const next = readAuthors(GM_getValue(keys.authors)).filter((author) => author.path !== path)
  GM_setValue(keys.authors, next)
  usePreferences.setState({ authors: next })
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
