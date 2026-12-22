import { findPostTime, formatPostDate, getPostArticle } from "./exact-time"
import { readPostAuthor } from "./author-filter"

const embeddedPost = '[data-slot="embedded-tweet-frame"]'
const statusLink = 'a[href*="/status/"]'
const tweetText = '[data-testid="tweetText"]'

export interface PostMarkdown {
  displayName: string
  handle: string
  date?: string
  text: string
  url: string
}

export function formatPostMarkdown(post: PostMarkdown) {
  const author = post.displayName
    ? `**${post.displayName}** (@${post.handle})`
    : `**@${post.handle}**`
  const date = post.date ? ` · ${post.date}` : ""
  const parts = [`${author}${date}`]
  if (post.text) parts.push(post.text)
  parts.push(post.url)
  return `${parts.join("\n\n")}\n`
}

function readPostBody(element: Element) {
  const parts: string[] = []
  function visit(node: Node) {
    if (node instanceof Text) {
      parts.push(node.data)
    } else if (node instanceof HTMLImageElement) {
      if (node.alt) parts.push(node.alt)
    } else if (node instanceof HTMLBRElement) {
      parts.push("\n")
    } else {
      if (node instanceof HTMLElement && /^(?:DIV|P|LI)$/u.test(node.tagName) && parts.length) {
        parts.push("\n")
      }
      for (const child of node.childNodes) visit(child)
    }
  }
  for (const child of element.childNodes) visit(child)
  return parts
    .join("")
    .replace(/[ \t]+\n/gu, "\n")
    .replace(/\n{3,}/gu, "\n\n")
    .trim()
}

function findPostText(article: Element) {
  for (const element of article.querySelectorAll(tweetText)) {
    if (element.closest("article") !== article || element.closest(embeddedPost)) continue
    return element
  }
}

export function readPostMarkdown(row: HTMLElement): string | undefined {
  const article = getPostArticle(row)
  if (!article) return

  const time = findPostTime(article)
  const link = time?.closest<HTMLAnchorElement>(statusLink) ?? article.querySelector(statusLink)
  const href = link?.getAttribute("href")
  if (!href) return

  let url: URL
  try {
    url = new URL(href, location.origin)
  } catch {
    return
  }
  const handleFromUrl = /^\/([a-z0-9_]{1,15})\/status\/\d+/iu.exec(url.pathname)?.[1]
  const author = readPostAuthor(row)
  const handle = author?.handle ?? handleFromUrl
  if (!handle) return

  const textElement = findPostText(article)
  const date = time?.dateTime ? new Date(time.dateTime) : undefined
  return formatPostMarkdown({
    displayName: author?.displayName ?? "",
    handle,
    date: date && Number.isFinite(date.getTime()) ? formatPostDate(date) : undefined,
    text: textElement ? readPostBody(textElement) : "",
    url: `https://x.com${url.pathname}`,
  })
}
