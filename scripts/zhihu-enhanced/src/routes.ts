export type PageKind = "feed" | "search" | "question" | "answer" | "article" | "profile" | "other"

export function supportsReaderUi(url: URL): boolean {
  return !/^\/(?:signin|signup|account|creator)(?:\/|$)/.test(url.pathname)
}

export function getPageKind(url: URL): PageKind {
  const path = url.pathname

  if (url.hostname === "zhuanlan.zhihu.com") {
    return /^\/p\/\d+\/?$/.test(path) ? "article" : "other"
  }

  if (path === "/" || /^\/(follow|hot|column-square|ring-feeds)\/?$/.test(path)) return "feed"
  if (/^\/search\/?$/.test(path)) return "search"
  if (/^\/question\/\d+\/answer\/\d+\/?$/.test(path)) return "answer"
  if (/^\/question\/\d+\/?$/.test(path)) return "question"
  if (/^\/(people|org)\/[^/]+\/?$/.test(path)) return "profile"
  return "other"
}
