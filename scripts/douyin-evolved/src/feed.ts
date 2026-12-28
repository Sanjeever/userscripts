function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value)
}

// Search and profile responses can have the same shape as the recommendation feed.
function isFeedUrl(url: unknown) {
  return (
    typeof url === "string" &&
    /^(?:https:\/\/www\.douyin\.com)?\/aweme\/v1\/web\/tab\/feed\/?(?:[?#]|$)/.test(url)
  )
}

function preserveNumbers(_key: string, value: unknown, context?: { source?: string }) {
  if (typeof value !== "number" || Math.abs(value) <= Number.MAX_SAFE_INTEGER) return value
  // Give the player the original text when IDs and cursors cannot be serialized losslessly.
  if (!context?.source || !("rawJSON" in JSON) || typeof JSON.rawJSON !== "function") {
    throw new Error("Lossless JSON serialization unavailable")
  }
  return JSON.rawJSON(context.source)
}

function filteredItems(data: Record<string, unknown>) {
  const items = data.aweme_list
  if (!Array.isArray(items) || (data.status_code != null && data.status_code !== 0)) return
  const keep = items.filter((item) => item?.is_ads !== true && item?.is_ads !== 1)
  // An empty batch can break pagination. Leave an all-ad batch for the badge detector.
  if (keep.length > 0 && keep.length < items.length) return keep
}

export function filterFeed(input: unknown) {
  try {
    const text = typeof input === "string"
    if (text && !/"is_ads"\s*:\s*(?:true|1)\s*[,}]/.test(input)) return input
    const data: unknown = text ? JSON.parse(input, preserveNumbers) : input
    if (!isRecord(data)) return input
    const keep = filteredItems(data)
    if (!keep) return input
    const result = { ...data, aweme_list: keep }
    return text ? JSON.stringify(result) : result
  } catch {
    return input
  }
}

const workerFields = ["data", "response", "result", "payload", "body", "responseText"]

// Only inspect known message envelopes on the main thread. The Worker runs unmodified.
function filterWorkerPacket(packet: unknown, fromFeed = false, depth = 0) {
  if (!isRecord(packet)) return
  const url =
    packet.responseURL ||
    packet.url ||
    (isRecord(packet.config) && packet.config.url) ||
    (isRecord(packet.request) && packet.request.url)
  if (url) fromFeed = isFeedUrl(url)
  if ((url && !fromFeed) || Number(packet.status) >= 400 || Number(packet.status_code) > 0) return
  if (fromFeed && Array.isArray(packet.aweme_list)) {
    const keep = filteredItems(packet)
    if (keep) packet.aweme_list = keep
    return
  }
  if (depth >= 2) return
  for (const key of workerFields) {
    const input = packet[key]
    if (fromFeed && typeof input === "string") {
      const output = filterFeed(input)
      if (output !== input) packet[key] = output
    } else if (input && typeof input === "object") {
      filterWorkerPacket(input, fromFeed, depth + 1)
    }
  }
}

function wrapApi<T>(target: object, name: string, wrap: (read: T) => T) {
  try {
    const descriptor = Object.getOwnPropertyDescriptor(target, name)
    if (!descriptor?.configurable) return
    const key = descriptor.get ? "get" : "value"
    const read = descriptor[key]
    if (typeof read !== "function") return
    Object.defineProperty(target, name, { ...descriptor, [key]: wrap(read) })
  } catch {
    // A locked page API should not prevent the other hooks or badge detector from working.
  }
}

export function installFeedFilter(page: Window & typeof globalThis, enabled: () => boolean) {
  // Filter reads so native Response instances, headers, status, and clone() are preserved.
  type ReadResponse = (this: Response, ...args: unknown[]) => Promise<unknown>
  for (const method of ["json", "text"]) {
    wrapApi<ReadResponse>(
      page.Response?.prototype,
      method,
      (read) =>
        function (...args) {
          const result = read.apply(this, args)
          if (!enabled() || !this.ok || !isFeedUrl(this.url)) return result
          return result.then((input) => (enabled() ? filterFeed(input) : input))
        },
    )
  }

  const cache = new WeakMap<XMLHttpRequest, { input: unknown; output: unknown }>()
  for (const property of ["response", "responseText"]) {
    wrapApi<(this: XMLHttpRequest) => unknown>(
      page.XMLHttpRequest?.prototype,
      property,
      (read) =>
        function () {
          const input = read.call(this)
          if (
            !enabled() ||
            this.readyState !== 4 ||
            this.status < 200 ||
            this.status >= 300 ||
            !isFeedUrl(this.responseURL)
          )
            return input
          const cached = cache.get(this)
          if (cached && cached.input === input) return cached.output
          const output = filterFeed(input)
          cache.set(this, { input, output })
          return output
        },
    )
  }

  wrapApi<typeof Worker>(
    page,
    "Worker",
    (WorkerConstructor) =>
      new Proxy(WorkerConstructor, {
        construct(target, args, newTarget) {
          const worker: Worker = Reflect.construct(target, args, newTarget)
          worker.addEventListener(
            "message",
            (event) => {
              if (enabled()) filterWorkerPacket(event.data)
            },
            true,
          )
          return worker
        },
      }),
  )
}
