import { GM_addStyle } from "$"
import { icon } from "./dom"
import { t } from "./messages"
import { preferences } from "./preferences"
import {
  activeVideo,
  clickControl,
  feedItem,
  findNext,
  ignore,
  infoArea,
  liveSurface,
  qualityPlayer,
  qualityRank,
  slides,
  videoId,
  videoKey,
  visible,
} from "./video"

const adBadge =
  '[data-e2e="ad-label"], [data-e2e="feed-ad-label"], [data-e2e="ad-badge"], ' +
  '[data-e2e="ad-tag"], [data-e2e="feed-ad-tag"]'

function hasAdBadge(card: Element) {
  for (const badge of card.querySelectorAll(adBadge)) {
    if (!badge.closest(ignore) && visible(badge)) return true
  }

  // In some layouts the badge is a sibling of the author's profile link.
  const nickname =
    card.querySelector('[data-e2e="feed-video-nickname"]') ??
    Array.from(card.querySelectorAll('a[href*="/user/"]')).find(
      (link) => link.textContent.trim().startsWith("@") && !link.closest(ignore),
    )
  let row = (nickname?.closest("a") ?? nickname)?.parentElement
  if (row && row.childElementCount === 1 && row !== card) row = row.parentElement
  const regions = Array.from(card.querySelectorAll(infoArea))
  if (row && row !== card && card.contains(row) && !regions.some((area) => area.contains(row))) {
    regions.push(row)
  }

  // Douyin also renders a textless SVG badge alongside the nickname.
  for (const badge of card.querySelectorAll('svg[viewBox="0 0 30 16"]')) {
    if (badge.closest(ignore) || badge.closest('xg-controls, [role="toolbar"]')) continue
    if (regions.length && !regions.some((region) => region.contains(badge))) {
      if (!nickname) continue
      const nameBox = nickname.getBoundingClientRect()
      const badgeBox = badge.getBoundingClientRect()
      if (badgeBox.top >= nameBox.bottom || badgeBox.bottom <= nameBox.top) continue
    }
    if (visible(badge)) return true
  }

  // Match exact labels near author metadata, excluding nicknames and user-generated text.
  for (const region of regions) {
    for (const tag of region.querySelectorAll(
      'span, div, small, em, i, label, [aria-label="广告"], img[alt="广告"]',
    )) {
      const isLabel =
        (!tag.childElementCount && tag.textContent.trim() === "广告") ||
        tag.getAttribute("aria-label") === "广告" ||
        tag.getAttribute("alt") === "广告"
      if (
        isLabel &&
        !tag.closest(ignore) &&
        !tag.closest('a[href*="/user/"]') &&
        !nickname?.contains(tag) &&
        visible(tag)
      )
        return true
    }
  }
  return false
}

function inLiveRoom() {
  return document.documentElement.hasAttribute("data-dye-live")
}

function watchAds() {
  let timer: number | undefined
  let candidate: string | Element | undefined
  let skipped: string | Element | undefined
  let lastClick = 0

  function scheduleCheck() {
    if (preferences.getState().skipAds && !inLiveRoom() && !document.hidden && !timer) {
      timer = window.setTimeout(checkAd, 150)
    }
  }

  function checkAd() {
    timer = undefined
    controlObserver.disconnect()
    const active = activeVideo()
    if (!active || document.hidden || inLiveRoom()) {
      candidate = undefined
      return
    }
    const card = active.closest(feedItem) ?? active
    const key = videoKey(active, card)
    if (key === skipped && key !== card) return
    if (!hasAdBadge(card)) {
      candidate = skipped = undefined
      return
    }
    if (key === skipped) return
    // A badge can briefly survive a swipe. Confirm the same video twice before advancing.
    if (candidate !== key || Date.now() - lastClick < 550) {
      candidate = key
      scheduleCheck()
      return
    }
    const next = findNext(card, controlObserver)
    if (!next) return
    skipped = key
    lastClick = Date.now()
    candidate = undefined
    clickControl(next)
  }

  const controlObserver = new MutationObserver(scheduleCheck)
  const feedObserver = new MutationObserver((records) => {
    if (
      !timer &&
      records.some((r) => r.type !== "characterData" || r.target.nodeValue?.trim() === "广告")
    ) {
      scheduleCheck()
    }
  })
  function configureFilter() {
    feedObserver.disconnect()
    controlObserver.disconnect()
    window.clearTimeout(timer)
    timer = candidate = skipped = undefined
    if (!preferences.getState().skipAds) return
    feedObserver.observe(document.body, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: [
        "data-e2e",
        "data-e2e-vid",
        "data-e2e-aweme-id",
        "hidden",
        "disabled",
        "aria-disabled",
      ],
    })
    scheduleCheck()
  }
  document.addEventListener("playing", scheduleCheck, true)
  document.addEventListener("visibilitychange", scheduleCheck)
  configureFilter()
  preferences.subscribe((state, previous) => {
    if (state.skipAds !== previous.skipAds) configureFilter()
  })
  return scheduleCheck
}

const qualityMenu =
  ".douyin-player-playclarity-setting, .xgplayer-playclarity-setting, " +
  '.xgplayer-definition, [data-e2e="quality-selector"]'
const qualityItem =
  ".gear .virtual > :is(div, button, li):not(:has(.item)), .virtual .item, " +
  '.xgplayer-definition-list li, .xg-options-list li, [role="menuitemradio"], [role="option"]'
const unavailable =
  ':disabled, [disabled], [aria-disabled="true"], [data-disabled="true"], ' +
  '[data-state="disabled"], .disabled, .is-disabled, .locked, [hidden], a[download]'
const selectedQuality =
  '.active, .selected, [data-state="selected"], [data-selected="true"], ' +
  '[aria-selected="true"], [aria-checked="true"]'

interface QualityState {
  key: string | Element
  attempted: number
  manual: boolean
  probed: boolean
}

function rankItem(item: Element | null) {
  if (!item) return 0
  return qualityRank(
    item.textContent + (item.getAttribute("aria-label") ?? "") + (item.getAttribute("title") ?? ""),
  )
}

function loadQualityItems(menu: Element, state: QualityState) {
  // Some players populate the menu on first hover. Probe once without moving focus.
  const trigger = menu.querySelector(".btn")
  if (!trigger || state.probed || menu.matches(":hover, :focus-within")) return
  state.probed = true
  menu.setAttribute("data-dye-load-quality", "")
  trigger.dispatchEvent(new MouseEvent("mouseover", { bubbles: true }))
  menu.dispatchEvent(new MouseEvent("mouseenter"))
  window.setTimeout(() => {
    if (!menu.matches(":hover, :focus-within")) {
      trigger.dispatchEvent(new MouseEvent("mouseout", { bubbles: true }))
      menu.dispatchEvent(new MouseEvent("mouseleave"))
    }
    menu.removeAttribute("data-dye-load-quality")
  }, 600)
}

function watchQuality() {
  GM_addStyle(
    "[data-dye-load-quality]:not(:hover, :focus-within) .gear { opacity: 0 !important; pointer-events: none !important }",
  )
  let timer: number | undefined
  let state: QualityState | undefined
  let selecting = false

  function currentQualityMenu() {
    const active = activeVideo()
    const card = active?.closest(feedItem) ?? active?.closest(qualityPlayer) ?? active
    for (const menu of (card ?? document).querySelectorAll(qualityMenu)) {
      if (menu.closest(ignore + ', .dy-dl-video-btn, [data-e2e="feed-live"]')) continue
      const owner = card ?? menu.closest(qualityPlayer)
      if (!owner || (!card && !visible(owner))) continue
      const video = owner.querySelector("video")
      if (!card && owner.closest(slides) && (!video || video.paused)) continue
      // Changing quality can change the source URL without changing the current video.
      const key =
        videoId(active, owner) ||
        new URLSearchParams(location.search).get("modal_id") ||
        location.pathname.match(/^\/video\/(\d+)/)?.[1] ||
        video ||
        owner
      if (state?.key !== key) state = { key, attempted: 0, manual: false, probed: false }
      return { menu, state }
    }
  }

  function applyQuality() {
    timer = undefined
    menuObserver.disconnect()
    if (!preferences.getState().highestQuality || document.hidden || inLiveRoom()) return
    const selection = currentQualityMenu()
    if (!selection || selection.state.manual) return
    const { menu, state } = selection
    menuObserver.observe(menu, {
      subtree: true,
      childList: true,
      characterData: true,
      attributeFilter: [
        "class",
        "disabled",
        "aria-disabled",
        "data-disabled",
        "data-state",
        "hidden",
        "aria-label",
        "title",
      ],
    })
    const items = menu.querySelectorAll<HTMLElement>(qualityItem)
    if (!items.length) return loadQualityItems(menu, state)
    let best: HTMLElement | undefined
    let max = 0
    let current: number | undefined
    for (const item of items) {
      if (item.matches(unavailable) || item.querySelector("a[download], .locked, [disabled]"))
        continue
      const rank = rankItem(item)
      if (item.matches(selectedQuality)) current = rank
      if (rank > max) {
        max = rank
        best = item
      }
    }
    // A new playback event can follow a quality change. Never retry the same resolution.
    current ??= rankItem(menu.querySelector(".btn"))
    if (!best || max <= state.attempted || max <= current) return
    state.attempted = max
    selecting = true
    try {
      best.click()
    } finally {
      selecting = false
    }
  }

  function scheduleQuality() {
    if (preferences.getState().highestQuality && !document.hidden && !timer) {
      timer = window.setTimeout(applyQuality, 100)
    }
  }
  function onQualityClick(event: Event) {
    if (selecting || !(event.target instanceof Element) || !event.target.closest(qualityItem))
      return
    const menu = event.target.closest(qualityMenu)
    if (menu && menu === currentQualityMenu()?.menu && state) state.manual = true
  }
  const menuObserver = new MutationObserver(scheduleQuality)
  const qualityObserver = new MutationObserver((records) => {
    if (timer || inLiveRoom()) return
    for (const record of records) {
      if (
        record.type === "attributes" ||
        Array.from(record.addedNodes).some(
          (node) =>
            node instanceof Element &&
            (node.matches(qualityMenu) || node.querySelector(qualityMenu)),
        )
      ) {
        scheduleQuality()
        return
      }
    }
  })
  function configureQuality() {
    qualityObserver.disconnect()
    menuObserver.disconnect()
    window.clearTimeout(timer)
    timer = state = undefined
    const enabled = preferences.getState().highestQuality
    const listen = enabled ? "addEventListener" : "removeEventListener"
    document[listen]("click", onQualityClick, true)
    document[listen]("playing", scheduleQuality, true)
    document[listen]("loadedmetadata", scheduleQuality, true)
    document[listen]("visibilitychange", scheduleQuality)
    if (!enabled) return
    qualityObserver.observe(document.body, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-e2e", "data-e2e-vid", "data-e2e-aweme-id"],
    })
    scheduleQuality()
  }
  configureQuality()
  preferences.subscribe((options, previous) => {
    if (options.highestQuality !== previous.highestQuality) configureQuality()
  })
  return scheduleQuality
}

const holdSurface = qualityPlayer + ", " + feedItem + ', [data-e2e="feed-active-video"]'
const holdExcluded = [
  liveSurface,
  infoArea,
  qualityMenu,
  "#videoSideCard",
  "#relatedVideoCard",
  "#searchSideCard",
  "a",
  "button",
  "input",
  "select",
  "textarea",
  "label",
  "dialog",
  '[contenteditable="true"]',
  '[role="button"]',
  '[role="slider"]',
  '[role="toolbar"]',
  '[role="menu"]',
  '[role="textbox"]',
  "xg-controls",
  "xg-icon",
  ".xgplayer-controls",
  ".xgplayer-playswitch",
  ".douyin-player-controls",
  ".douyin-player-controls-inner",
  ".xgplayer-progress",
  '[data-e2e*="comment"]',
  '[data-e2e="video-avatar"]',
  '[data-e2e="feed-video-nickname"]',
  '[data-e2e="feed-follow-icon"]',
  '[data-e2e="video-desc"]',
  '[data-e2e="video-player-digg"]',
  '[data-e2e="video-player-collect"]',
  '[data-e2e="video-player-share"]',
  '[data-e2e="video-play-more"]',
].join(", ")

function createSpeedHint() {
  const host = document.createElement("div")
  host.id = "dye-hold-speed"
  host.setAttribute("role", "status")
  const shadow = host.attachShadow({ mode: "open" })
  const style = document.createElement("style")
  style.textContent = [
    ":host { display: flex; align-items: center; gap: 6px; position: fixed; z-index: 2147483647;",
    "transform: translateX(-50%); pointer-events: none; user-select: none;",
    "padding: 7px 15px; border-radius: 20px; color: white; background: #111219cc;",
    "font: 600 14px/1.5 system-ui; white-space: nowrap; }",
    "svg { width: 18px; height: 18px; fill: currentColor }",
  ].join("\n")
  const text = document.createElement("span")
  shadow.append(style, icon("M2 4L12 12 2 20ZM12 4L22 12 12 20Z"), text)
  return { host, text }
}

type PressEvent = MouseEvent & {
  isPrimary?: boolean
  pointerType?: string
  sourceCapabilities?: { firesTouchEvents?: boolean } | null
}

function watchHoldSpeed() {
  let cancelHold: (() => void) | undefined
  let suppressClick: Element | undefined
  const hint = createSpeedHint()

  function onVideoPress(event: PressEvent) {
    suppressClick = undefined
    const rate = preferences.getState().holdSpeed
    if (
      !rate ||
      cancelHold ||
      event.button !== 0 ||
      event.isPrimary === false ||
      (event.pointerType && event.pointerType !== "mouse") ||
      event.sourceCapabilities?.firesTouchEvents ||
      document.hidden ||
      inLiveRoom()
    )
      return
    const target = event.target
    if (!(target instanceof Element) || target.closest(holdExcluded)) return
    const surface = target.closest(holdSurface) ?? target.closest("video")
    if (!surface) return
    // Mouse events often originate on a transparent gesture layer covering the video.
    const video =
      target instanceof HTMLVideoElement
        ? target
        : Array.from(surface.querySelectorAll("video")).find((el) => {
            const rect = el.getBoundingClientRect()
            return (
              event.clientX >= rect.left &&
              event.clientX <= rect.right &&
              event.clientY >= rect.top &&
              event.clientY <= rect.bottom &&
              visible(el)
            )
          })
    if (!video || video.ended || !visible(video) || video.closest(liveSurface)) return
    const active = video.closest('[data-e2e="feed-active-video"]')
    const card = video.closest(feedItem) ?? active ?? surface
    if (!active && card.closest(slides)) {
      const current = activeVideo()
      if (current && !card.contains(current)) return
    }
    const key = videoKey(active ?? card, card)
    const source = video.currentSrc
    const events = new AbortController()
    let previous: { rate: number; paused: boolean } | undefined
    const samePlayback = () =>
      video.isConnected &&
      !video.closest(liveSurface) &&
      video.closest('[data-e2e="feed-active-video"]') === active &&
      card.contains(video) &&
      videoKey(active ?? card, card) === key &&
      video.currentSrc === source

    const stopHold = () => {
      if (cancelHold !== stopHold) return
      cancelHold = undefined
      window.clearTimeout(timer)
      events.abort()
      observer.disconnect()
      if (!previous) return
      hint.host.remove()
      if (video.playbackRate === rate) video.playbackRate = previous.rate
      if (previous.paused && !video.paused && samePlayback()) video.pause()
      // Suppress only the synthetic click following this long press.
      suppressClick = surface
    }
    cancelHold = stopHold
    const timer = window.setTimeout(() => {
      if (document.hidden || inLiveRoom() || !samePlayback() || !visible(video) || video.ended) {
        stopHold()
        return
      }
      previous = { rate: video.playbackRate, paused: video.paused }
      try {
        video.playbackRate = rate
        if (previous.paused) void video.play()?.catch(stopHold)
      } catch {
        stopHold()
        return
      }
      const rect = video.getBoundingClientRect()
      hint.host.style.left = (Math.max(0, rect.left) + Math.min(innerWidth, rect.right)) / 2 + "px"
      hint.host.style.top = Math.max(0, rect.top) + 28 + "px"
      hint.text.textContent = t().speedHint(rate)
      ;(document.fullscreenElement ?? document.body).append(hint.host)
    }, 400)

    // Watch for a card change or a reused player only for the duration of the press.
    const observer = new MutationObserver(() => {
      if (inLiveRoom() || !samePlayback()) stopHold()
    })
    observer.observe(document.documentElement, {
      subtree: true,
      childList: true,
      attributeFilter: ["data-e2e", "data-e2e-vid", "data-e2e-aweme-id", "data-dye-live", "src"],
    })
    const options = { capture: true, signal: events.signal }
    for (const type of ["pointerup", "mouseup", "pointercancel", "dragstart", "pagehide"]) {
      window.addEventListener(type, stopHold, options)
    }
    window.addEventListener("blur", stopHold, { signal: events.signal })
    window.addEventListener(
      "mousemove",
      (move) => {
        if (
          !(move.buttons & 1) ||
          (!previous && Math.hypot(move.clientX - event.clientX, move.clientY - event.clientY) > 10)
        )
          stopHold()
      },
      options,
    )
    document.addEventListener("visibilitychange", stopHold, options)
    for (const type of ["pause", "ended", "emptied", "loadstart"])
      video.addEventListener(type, stopHold, options)
  }

  window.addEventListener(
    "PointerEvent" in window ? "pointerdown" : "mousedown",
    onVideoPress,
    true,
  )
  window.addEventListener(
    "click",
    (event) => {
      if (!suppressClick || event.button !== 0 || !event.detail) return
      if (event.target instanceof Node && suppressClick.contains(event.target)) {
        event.preventDefault()
        event.stopImmediatePropagation()
      }
      suppressClick = undefined
    },
    true,
  )
  preferences.subscribe((state, previous) => {
    if (state.holdSpeed !== previous.holdSpeed) cancelHold?.()
  })
}

export function installPlayback() {
  const scheduleCheck = watchAds()
  const scheduleQuality = watchQuality()
  watchHoldSpeed()
  return () => {
    scheduleCheck()
    scheduleQuality()
  }
}
