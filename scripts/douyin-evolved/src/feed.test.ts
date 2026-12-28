import { describe, expect, it } from "vitest"
import { filterFeed, installFeedFilter } from "./feed"

const feedUrl = "/aweme/v1/web/tab/feed/?count=10"
const items = [
  { id: 1 },
  { is_ads: true },
  { id: 2, is_ads: 1 },
  { id: 3, is_ads: "1", shopping: true },
]
const feed = { status_code: 0, aweme_list: items, has_more: 1 }
const filtered = { ...feed, aweme_list: [items[0], items[3]] }

describe("recommendation feed", () => {
  it("removes only explicit ad flags without mutating the original feed", () => {
    expect(filterFeed(feed)).toEqual(filtered)
    expect(feed.aweme_list).toHaveLength(4)
  })

  it("preserves long numeric IDs and pagination cursors in response text", () => {
    const text =
      '{"aweme_list":[{"is_ads":true},{"id":9123456789012345678}],"cursor":9876543210987654321}'
    expect(filterFeed(text)).toBe(
      '{"aweme_list":[{"id":9123456789012345678}],"cursor":9876543210987654321}',
    )
  })

  it("leaves errors, unrecognized responses, and batches with no remaining videos intact", () => {
    for (const input of [
      { ...feed, status_code: 1 },
      { aweme_list: [{ is_ads: true }] },
      '{"aweme_list": [{"is_ads":1}]}',
      '{"is_ads":true,',
      { aweme_list: [{}] },
      null,
    ]) {
      expect(filterFeed(input)).toBe(input)
    }
  })
})

function mockPage() {
  const page = {
    Response: class {
      constructor(
        public url: string,
        public ok = true,
      ) {}
      async json() {
        return feed
      }
      async text() {
        return JSON.stringify(feed)
      }
    },
    XMLHttpRequest: class {
      responseURL = feedUrl
      readyState = 4
      status = 200
      get response() {
        return feed
      }
      get responseText() {
        return JSON.stringify(feed)
      }
    },
    Worker: class extends EventTarget {},
  }
  let enabled = true
  installFeedFilter(page as unknown as Window & typeof globalThis, () => enabled)
  return {
    ...page,
    disable: () => {
      enabled = false
    },
  }
}

describe("page hooks", () => {
  it("limits Fetch filtering to successful reads of the exact recommendation endpoint", async () => {
    const { Response, disable } = mockPage()
    const response = new Response("https://www.douyin.com" + feedUrl)
    expect(await response.json()).toEqual(filtered)
    expect(await response.text()).toBe(JSON.stringify(filtered))
    expect(await new Response(feedUrl, false).json()).toBe(feed)
    expect(await new Response("https://example.com" + feedUrl).json()).toBe(feed)
    expect(await new Response("/aweme/v1/web/tab/feed/other/").json()).toBe(feed)
    const pending = response.json()
    disable()
    expect(await pending).toBe(feed)
    expect(await response.json()).toBe(feed)
  })

  it("shares cached XHR results and ignores unfinished and failed requests", () => {
    const { XMLHttpRequest, disable } = mockPage()
    const xhr = new XMLHttpRequest()
    expect(xhr.response).toEqual(filtered)
    expect(xhr.response).toBe(xhr.response)
    expect(xhr.responseText).toBe(JSON.stringify(filtered))
    xhr.readyState = 3
    expect(xhr.response).toBe(feed)
    xhr.readyState = 4
    xhr.status = 500
    expect(xhr.response).toBe(feed)
    xhr.status = 200
    disable()
    expect(xhr.response).toBe(feed)
  })

  it("filters nested Worker payloads only when the source is known", () => {
    const { Worker, disable } = mockPage()
    const worker = new Worker()
    function publish(data: unknown) {
      worker.dispatchEvent(new MessageEvent("message", { data }))
    }
    const packet = { config: { url: feedUrl }, response: { data: { ...feed } } }
    publish(packet)
    expect(packet.response.data).toEqual(filtered)
    const unrelated = { ...feed }
    publish({ data: unrelated })
    publish({ url: feedUrl, response: { url: "/search", data: unrelated } })
    publish({ url: feedUrl, status: 500, data: unrelated })
    disable()
    publish({ url: feedUrl, data: unrelated })
    expect(unrelated).toEqual(feed)
  })
})
