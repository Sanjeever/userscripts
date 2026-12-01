export function matchesPage(pattern: string, url: URL) {
  const parts = /^(https?):\/\/([^/]+)(\/.*)$/.exec(pattern)
  if (!parts) throw new Error(`Unsupported match pattern: ${pattern}`)
  const [, scheme, host, pathname] = parts
  if (`${scheme}:` !== url.protocol || (host !== "*" && host !== url.hostname)) return false
  const path = pathname!.split("*").map((part) => part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"))
  return new RegExp(`^${path.join(".*")}$`).test(url.pathname + url.search)
}
