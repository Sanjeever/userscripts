export interface ResolveOptions {
  unwrapRedirects: boolean
  cleanTracking: boolean
  pageOrigin: string
}

interface RedirectRule {
  hosts: string[]
  paths?: string[]
  params: string[]
}

const redirectRules: RedirectRule[] = [
  { hosts: ["link.zhihu.com", "link.csdn.net", "link.juejin.cn"], params: ["target"] },
  {
    hosts: ["www.google.com", "google.com"],
    paths: ["/url", "/url/"],
    params: ["q", "url"],
  },
  {
    hosts: ["steamcommunity.com", "www.steamcommunity.com"],
    paths: ["/linkfilter", "/linkfilter/"],
    params: ["url"],
  },
  { hosts: ["l.facebook.com"], paths: ["/l.php"], params: ["u"] },
  { hosts: ["weibo.cn", "www.weibo.cn"], paths: ["/sinaurl", "/sinaurl/"], params: ["u"] },
  {
    hosts: ["www.youtube.com", "youtube.com"],
    paths: ["/redirect", "/redirect/"],
    params: ["q", "url"],
  },
]

const trackingParams = new Set([
  "fbclid",
  "gclid",
  "gbraid",
  "wbraid",
  "dclid",
  "msclkid",
  "twclid",
  "yclid",
  "igshid",
  "mc_cid",
  "mc_eid",
  "_hsenc",
  "_hsmi",
  "spm",
  "spm_id_from",
  "vd_source",
  "from_spmid",
  "share_source",
  "share_medium",
  "share_plat",
  "share_tag",
  "share_session_id",
  "bbkid",
])

function findRedirectParameter(url: URL) {
  for (const rule of redirectRules) {
    if (!rule.hosts.includes(url.hostname)) continue
    if (rule.paths && !rule.paths.includes(url.pathname)) continue
    for (const param of rule.params) {
      const values = url.searchParams.getAll(param)
      const value = values[0]
      if (values.length === 1 && value) return value
    }
  }
}

export function unwrapRedirect(url: URL): string | undefined {
  const candidate = findRedirectParameter(url)
  if (!candidate || !/^https?:\/\//iu.test(candidate)) return

  let target: URL
  try {
    target = new URL(candidate)
  } catch {
    return
  }
  if (
    (target.protocol !== "https:" && target.protocol !== "http:") ||
    target.username ||
    target.password ||
    target.hostname === url.hostname
  ) {
    return
  }
  return target.href
}

export function cleanTrackingParams(url: URL): string | undefined {
  let changed = false
  for (const name of Array.from(url.searchParams.keys())) {
    const lower = name.toLowerCase()
    if (lower.startsWith("utm_") || trackingParams.has(lower)) {
      url.searchParams.delete(name)
      changed = true
    }
  }
  return changed ? url.href : undefined
}

export function resolveLink(value: string, base: string, options: ResolveOptions) {
  let parsed: URL
  try {
    parsed = new URL(value, base)
  } catch {
    return
  }
  if (
    (parsed.protocol !== "http:" && parsed.protocol !== "https:") ||
    parsed.username ||
    parsed.password
  ) {
    return
  }

  const original = parsed.href
  let current = new URL(original)
  let unwrapped = false
  if (options.unwrapRedirects) {
    const target = unwrapRedirect(current)
    if (target) {
      current = new URL(target)
      unwrapped = true
    }
  }
  if (options.cleanTracking && (unwrapped || current.origin !== options.pageOrigin)) {
    const cleaned = cleanTrackingParams(current)
    if (cleaned) current = new URL(cleaned)
  }
  return current.href !== original ? current.href : undefined
}
