import { monkeyWindow } from "$"
import { nav } from "./dom"
import { preferences } from "./preferences"
import type { createSettings } from "./settings"
import type { installSidebar } from "./sidebar"
import { videoModal, visible } from "./video"

export function installLiveRoom(
  liveHost: boolean,
  settings: ReturnType<typeof createSettings>,
  sidebar: ReturnType<typeof installSidebar>,
  resumePlayback?: () => void,
) {
  const root = document.documentElement
  const { trigger } = settings
  const { updateSidebarPage, refreshSidebar, finishSlide } = sidebar
  // Only filter complete gift notices. A regular message may use the same words.
  const itemSelector =
    '.webcast-chatroom___item, .webcast-chatroom___item_new, [data-e2e="chat-item"]'
  const rowSelector = itemSelector + ", :is(#chatroom, .webcast-chatroom___list) [data-index]"
  const giftSelector =
    ".webcast-chatroom___gift-message, .webcast-chatroom___gift-send, " +
    '.webcast-chatroom___gift-name, .webcast-chatroom___doodle-gift, [data-e2e="gift-message"], ' +
    '[data-message-type="gift"], [data-message-type="WebcastGiftMessage"]'
  function isGift(row: Element) {
    if (row.matches(giftSelector) || row.querySelector(giftSelector)) return true
    const text = row.textContent.replace(/\s/g, "")
    if (!/送出|送给|赠送/.test(text)) return false
    if (
      row.matches('[data-message-type="chat"]') ||
      row.querySelector(
        ".webcast-chatroom__chat-message, .webcast-chatroom___content-with-emoji-text",
      )
    )
      return false
    if (/(?:^|[:：])(?:送出|赠送)了?[^:：]{0,48}[×xX]\d+$/.test(text)) return true
    // A gift icon and count can also share a single span without a separator.
    for (const img of row.querySelectorAll('span > img[alt=""], span > [role="img"]')) {
      const line = img.parentElement?.textContent.trim() ?? ""
      if (/^送出(了)?.*[×xX]\s*\d+\s*$/.test(line) || /^送给\s*.+\s*\d+个/.test(line)) return true
    }
    return false
  }

  // Virtual chat lists recycle rows. Revisit changed rows instead of scanning the entire room.
  let chat: Element | null = null
  function filterRows(rows: Iterable<Element>) {
    for (const row of rows) {
      // Avoid hiding both a virtual list wrapper and its child.
      const wrapper = row.hasAttribute("data-index") && row.querySelector(itemSelector)
      row.toggleAttribute("data-dye-gift", !wrapper && isGift(row))
    }
  }
  const chatObserver = new MutationObserver((records) => {
    const changed = new Set<Element>()
    for (const { target, addedNodes, type } of records) {
      const el = target instanceof Element ? target : target.parentElement
      const row = el?.closest(rowSelector)
      if (el?.hasAttribute("data-dye-gift") && row !== el) el.removeAttribute("data-dye-gift")
      if (row) changed.add(row)
      if (row?.matches(itemSelector)) {
        // The row class may appear after the initial render.
        if (type === "attributes" && el === row) {
          const wrapper = row.parentElement?.closest("[data-index][data-dye-gift]")
          if (wrapper) changed.add(wrapper)
        }
        continue
      }
      for (const node of addedNodes) {
        if (!(node instanceof Element)) continue
        if (node.matches(rowSelector)) changed.add(node)
        for (const item of node.querySelectorAll(rowSelector)) changed.add(item)
      }
    }
    filterRows(changed)
  })
  function watchChat(next: Element | null) {
    if (chat === next) return
    chatObserver.disconnect()
    chat?.querySelectorAll("[data-dye-gift]").forEach((row) => row.removeAttribute("data-dye-gift"))
    chat = next
    if (!chat) return
    filterRows(chat.querySelectorAll(rowSelector))
    chatObserver.observe(chat, {
      childList: true,
      subtree: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "data-index", "data-message-type", "data-e2e"],
    })
  }

  const roomSelector = '[data-e2e="living-container"], #room_info_bar, #HeaderLeftLayout'
  // Prefer the actual chat list over empty layout slots on the live site.

  const chatRoots = [
    '[id="chatroom"]',
    '[id="RightBackgroundLayout"]',
    ".webcast-chatroom___list",
    '[id="RightPanelLayout"]',
  ]
  function findChat(scope: ParentNode) {
    for (const selector of chatRoots) {
      const area = scope.querySelector(selector)
      if (area) return area
    }
    return null
  }
  const moreSelector = '[aria-label="更多"], [title="更多"], [data-e2e="more"]'
  const fullscreenBack = '[data-e2e="fullscreen-back"]'
  const landmarks = [
    roomSelector,
    videoModal,
    ".__leftContainer",
    ...chatRoots,
    fullscreenBack,
    "#douyin-header",
    "#ContainerBackgroundLayout",
    nav,
  ].join(", ")
  let header: Element | undefined | null,
    frame = 0
  function scheduleRoom() {
    if (!frame) frame = requestAnimationFrame(refreshRoom)
  }

  // Entering theater mode may change only the player class.
  const modeObserver = new MutationObserver(scheduleRoom)
  let returnButton: Element | undefined, fullscreenButton: Element | null | undefined
  function updateLiveLayout(room: Element | undefined | null) {
    modeObserver.disconnect()
    const siteHeader = document.getElementById("douyin-header")
    fullscreenButton = room?.querySelector(fullscreenBack)
    let full = !!room && !!document.fullscreenElement
    if (room) {
      const layers = new Set([room.querySelector("#ContainerBackgroundLayout")])
      for (let el: Element | null = room; el; el = el.parentElement) layers.add(el)
      for (const layer of layers) {
        if (!layer) continue
        modeObserver.observe(layer, { attributeFilter: ["class"] })
        if (
          layer.matches(
            ".__fullScreenOrTheaterOn, .live-player-is-theater-on, .xgplayer-fullscreen-parent",
          )
        )
          full = true
      }
      if (fullscreenButton) {
        modeObserver.observe(fullscreenButton, {
          attributeFilter: ["hidden", "class", "style", "aria-hidden"],
        })
        if (!full && visible(fullscreenButton) && !(siteHeader && visible(siteHeader))) full = true
      }
    }
    if (root.hasAttribute("data-dye-live-fullscreen") !== full) {
      finishSlide()
      root.toggleAttribute("data-dye-live-fullscreen", full)
      refreshSidebar()
    }

    // The native back control is sometimes a div containing an icon and a label.
    let next
    if (room && !full && siteHeader) {
      const links = siteHeader.querySelectorAll(
        'button, a, [role="button"], [data-click="doubleClick"] > div:first-child, div:has(> span:first-child > svg)',
      )
      next = Array.from(links).find((el) =>
        (el.getAttribute("aria-label") || el.getAttribute("title") || el.textContent)
          .trim()
          .startsWith("返回"),
      )
    }
    if (next !== returnButton) {
      returnButton?.removeAttribute("data-dye-live-return")
      returnButton = next
      returnButton?.setAttribute("data-dye-live-return", "")
    }
  }
  document.addEventListener("fullscreenchange", scheduleRoom)
  // Douyin keeps some hidden video detail overlays mounted for reuse.
  const modalObserver = new MutationObserver(scheduleRoom)
  const visibility = new IntersectionObserver(scheduleRoom, { threshold: [0, 0.5] })
  let observed: Element[] = []
  function refreshRoom() {
    cancelAnimationFrame(frame)
    frame = 0
    const hidden = preferences.getState().liveHidden
    const views = Array.from(document.querySelectorAll(`${roomSelector}, ${videoModal}`)).filter(
      (el) => !el.closest('[data-e2e="feed-live"]'),
    )
    for (const old of observed) if (!views.includes(old)) visibility.unobserve(old)
    for (const view of views) if (!observed.includes(view)) visibility.observe(view)
    observed = views
    const modals = views.filter((el) => el.matches(videoModal))
    modalObserver.disconnect()
    for (const modal of modals) {
      modalObserver.observe(modal, { attributeFilter: ["class", "style", "hidden", "aria-hidden"] })
    }
    updateSidebarPage(modals)
    const current = views.find((el) => el.matches(roomSelector) && visible(el))
    const roomPath = liveHost
      ? /^\/\d+/.test(location.pathname)
      : /^\/(?:(?:root|follow)\/live(?:\/|$)|live\/\d+)/.test(location.pathname)
    if (root.hasAttribute("data-dye-live") !== Boolean(current || roomPath)) refreshSidebar()
    if (!current && !roomPath) {
      if (root.hasAttribute("data-dye-live")) {
        root.removeAttribute("data-dye-live")
        updateLiveLayout(null)
        settings.close()
        resumePlayback?.()
      }
      header = null
      trigger.remove()
      watchChat(null)
      return
    }
    root.setAttribute("data-dye-live", [...hidden].join(" "))
    // Wait for a room container. A preview card in the feed must not receive the trigger.
    const container = current?.closest(
      '[data-e2e="living-container"], #ContainerBackgroundLayout, .live-main',
    )
    const room = container || current
    updateLiveLayout(room)
    const bar = room?.matches("#room_info_bar") ? room : room?.querySelector('[id="room_info_bar"]')
    const left = room?.matches("#HeaderLeftLayout")
      ? room
      : room?.querySelector('[id="HeaderLeftLayout"]:not(:empty)')
    header =
      bar?.querySelector(".__leftContainer") ||
      bar?.querySelector(moreSelector)?.parentElement ||
      left
    if (header) {
      for (const copy of header.querySelectorAll("#dye-live-settings-button")) {
        if (copy !== trigger) copy.remove()
      }
      const more = header.querySelector(moreSelector)
      if (more) {
        if (more.nextElementSibling !== trigger) more.after(trigger)
      } else if (header.lastElementChild !== trigger) header.append(trigger)
    } else trigger.remove()
    const scope = current?.closest('[data-e2e="living-container"]') || container || document
    watchChat((current || liveHost) && hidden.has("chat") ? findChat(scope) : null)
  }
  new MutationObserver((records) => {
    if (frame) return
    if (
      (header && !trigger.isConnected) ||
      (chat && !chat.isConnected) ||
      (fullscreenButton && !fullscreenButton.isConnected) ||
      observed.some((area) => !area.isConnected)
    )
      return scheduleRoom()
    for (const record of records) {
      if (!(record.target instanceof Element) || chat?.contains(record.target)) continue
      if (
        record.target === header ||
        record.target.id === "HeaderLeftLayout" ||
        (root.hasAttribute("data-dye-live") && record.target.closest("#douyin-header")) ||
        (record.type === "attributes" && record.target.matches(landmarks)) ||
        Array.from(record.addedNodes).some(
          (node) =>
            node instanceof Element && (node.matches(landmarks) || node.querySelector(landmarks)),
        )
      )
        return scheduleRoom()
    }
  }).observe(document.body, { childList: true, subtree: true, attributeFilter: ["id", "data-e2e"] })

  preferences.subscribe((state, previous) => {
    if (state.liveHidden !== previous.liveHidden) refreshRoom()
  })
  monkeyWindow.addEventListener("urlchange", scheduleRoom)
  window.addEventListener("pageshow", scheduleRoom)
  refreshRoom()
}
