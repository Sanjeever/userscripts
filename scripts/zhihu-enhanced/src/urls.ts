const zhihu = "https://www.zhihu.com"

export function parseUrl(value: string, base?: string | URL): URL | undefined {
  try {
    return new URL(value, base)
  } catch {
    return
  }
}

export function getProfilePath(value: string): string | undefined {
  const url = parseUrl(value, zhihu)
  if (
    !url ||
    url.origin !== zhihu ||
    url.username ||
    url.password ||
    !/^\/(people|org)\/[^/]+\/?$/.test(url.pathname)
  ) {
    return
  }

  return url.pathname.replace(/\/$/, "").replace(/%[a-f\d]{2}/gi, (part) => part.toUpperCase())
}

export function getExternalTarget(value: string): string | undefined {
  const wrapper = parseUrl(value, zhihu)
  if (wrapper?.origin !== "https://link.zhihu.com" || wrapper.pathname !== "/") return

  const [target, ...duplicates] = wrapper.searchParams.getAll("target")
  if (!target || duplicates.length || !/^https?:\/\//i.test(target)) return

  const url = parseUrl(target)
  if (
    url &&
    (url.protocol === "https:" || url.protocol === "http:") &&
    url.hostname !== wrapper.hostname &&
    !url.username &&
    !url.password
  ) {
    return url.href
  }
}
