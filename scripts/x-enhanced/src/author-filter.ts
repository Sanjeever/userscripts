import type { PreferenceKey, Preferences } from "./preferences"
import { xSelectors } from "./site"

export const authorPresets = {
  authorPresetMtf: /\b(?:mtf|male[ -]+to[ -]+female)\b/u,
  authorPresetTransWoman: /\btrans[ -]+wom[ae]n\b/u,
  authorPresetChinese: /跨女|跨性[别別]女性/u,
  authorPresetTransFlag: /🏳\uFE0F?\u200D⚧\uFE0F?/u,
} satisfies Partial<Record<PreferenceKey, RegExp>>

export const authorPresetKeys = Object.keys(authorPresets) as (keyof typeof authorPresets)[]

const handlePattern = /^[a-z0-9_]{1,15}$/iu
const profilePath = /^\/([a-z0-9_]{1,15})$/iu
const statusPath = /^\/([a-z0-9_]{1,15})\/status\/\d+(?:[/?#]|$)/iu
const legacyAuthor = xSelectors.timeline.legacyAuthor
const embeddedPost = xSelectors.timeline.embeddedPost
const emoji = /\p{Extended_Pictographic}/u

type PostAuthor = { handle: string; displayName: string }
type AuthorFilterOptions = Pick<
  Preferences,
  "filterAuthors" | "authorRules" | keyof typeof authorPresets
>

function normalize(value: string) {
  return value.normalize("NFKC").trim().replace(/\s+/gu, " ").toLowerCase()
}

export function parseAuthorRules(value: string) {
  const handles = new Set<string>()
  const keywords = new Set<string>()
  let invalidHandle = false
  for (const line of value.split(/\r?\n/u)) {
    const rule = normalize(line)
    if (!rule) continue
    if (rule.startsWith("@")) {
      const handle = rule.slice(1)
      if (handlePattern.test(handle)) handles.add(handle)
      else invalidHandle = true
    } else {
      keywords.add(rule)
    }
  }
  return { handles, keywords, invalidHandle }
}

export function createAuthorMatcher(options: AuthorFilterOptions) {
  if (!options.filterAuthors) return
  const { handles, keywords } = parseAuthorRules(options.authorRules)
  const presets = authorPresetKeys.filter((key) => options[key]).map((key) => authorPresets[key])
  if (!handles.size && !keywords.size && !presets.length) return

  return ({ handle, displayName }: PostAuthor) => {
    if (handles.has(handle.toLowerCase())) return true
    const name = normalize(displayName)
    for (const keyword of keywords) {
      if (name.includes(keyword)) return true
    }
    return presets.some((preset) => preset.test(name))
  }
}

function linkText(link: Element) {
  if (!link.querySelector("img[alt]")) return link.textContent.trim()

  const nodes = link.ownerDocument.createNodeIterator(
    link,
    NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT,
  )
  let text = ""
  for (let node = nodes.nextNode(); node; node = nodes.nextNode()) {
    if (node instanceof Text) text += node.data
    if (node instanceof HTMLImageElement && emoji.test(node.alt)) text += node.alt
  }
  return text.trim()
}

export function readPostAuthor(row: HTMLElement): PostAuthor | undefined {
  const article = row.localName === "article" ? row : row.querySelector("article")
  if (!article) return

  const header = article.querySelector(legacyAuthor)
  const status = article.parentElement?.getAttribute("data-href") ?? ""
  const statusHandle = statusPath.exec(status)?.[1]?.toLowerCase()
  if (!statusHandle && !header) return

  const links = statusHandle
    ? (header ?? article).querySelectorAll(`a[href="/${statusHandle}" i]`)
    : header?.querySelectorAll("a[href]")
  const names = new Map<string, string>()
  for (const link of links ?? []) {
    if (link.closest("article") !== article || link.closest(embeddedPost)) continue
    const handle = profilePath.exec(link.getAttribute("href") ?? "")?.[1]?.toLowerCase()
    const text = linkText(link)
    if (!handle || !text) continue
    if (text.toLowerCase() === `@${handle}`) {
      return { handle, displayName: names.get(handle) ?? "" }
    }
    names.set(handle, text)
  }

  if (statusHandle) return { handle: statusHandle, displayName: "" }
}
