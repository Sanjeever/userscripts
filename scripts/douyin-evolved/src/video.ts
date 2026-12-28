export const slides = ':is(#slidelist, .recommend-slidelist, [data-e2e="slideList"])'
export const switchRail =
  ":is(.recommend-out-switch-btn, #douyin-right-container > .xgplayer-playswitch, " +
  "#douyin-right-container > .douyin-player-playswitch)"
export const videoModal =
  '.modal-video-container, #video-detail-modal, [data-e2e="video-detail-modal"]'
export const feedItem =
  '[data-e2e="feed-item"], [data-e2e="recommend-item"], .dySwiperSlide, #slider-card'
export const infoArea =
  '[data-e2e="video-author"], #video-info-wrap, [data-e2e="video-info"], ' +
  '[data-e2e="feed-video-info"]'
export const ignore =
  '[data-e2e*="comment" i], [data-e2e*="desc" i], [data-e2e*="title" i], ' +
  '[data-e2e*="danmu" i], [contenteditable="true"], [role="textbox"]'
export const qualityPlayer =
  '.douyin-player, .xgplayer, .playerContainer, .basePlayerContainer, [data-e2e="video-detail"]'
export const liveSurface = '#PlayerLayout, [data-e2e="feed-live"], [data-e2e="live-player"]'
const nextButton =
  '[data-e2e="video-switch-next-arrow"], [data-e2e="video-switch-next"], ' +
  '[data-e2e="feed-next"], .xgplayer-playswitch-next, .douyin-player-playswitch-next'

export function visible(element: Element, allowHiddenRail = false) {
  const rect = element.getBoundingClientRect()
  return (
    rect.width > 0 &&
    rect.height > 0 &&
    rect.bottom > 0 &&
    rect.right > 0 &&
    rect.top < innerHeight &&
    rect.left < innerWidth &&
    (!element.checkVisibility ||
      element.checkVisibility({ opacityProperty: true, visibilityProperty: !allowHiddenRail }))
  )
}

export function activeVideo() {
  // Several cards are preloaded. Prefer the site's active marker to avoid acting on a neighbor.
  const list = document.getElementById("slidelist") ?? document
  const marked = list.querySelectorAll('[data-e2e="feed-active-video"]')
  if (marked.length) return Array.from(marked).find((el) => visible(el))
  return (
    Array.from(document.querySelectorAll<HTMLVideoElement>("#slidelist video"))
      .find((video) => !video.paused && visible(video))
      ?.closest(feedItem) ?? undefined
  )
}

export function videoId(active: Element | undefined, card: Element) {
  return (
    active?.getAttribute("data-e2e-vid") ||
    card.getAttribute("data-e2e-vid") ||
    active?.getAttribute("data-e2e-aweme-id") ||
    card.getAttribute("data-e2e-aweme-id")
  )
}

export function videoKey(active: Element, card: Element) {
  return (
    videoId(active, card) ||
    (card instanceof HTMLVideoElement && card.currentSrc) ||
    card.querySelector("video")?.currentSrc ||
    card
  )
}

export function findNext(card: Element, observer?: MutationObserver) {
  const scope = card.closest(videoModal) ?? card.closest("#douyin-right-container") ?? document
  const controls = Array.from(scope.querySelectorAll(nextButton)).filter((el) => {
    const owner = el.closest(feedItem)
    return !owner || owner === card
  })
  // The script can hide the rail while keeping its native arrows usable for programmatic clicks.
  const hideRightRail = document.documentElement.hasAttribute("data-dye-hide-right-rail")
  const next = controls.find(
    (el) =>
      !el.closest(':disabled, [aria-disabled="true"], .disabled, [hidden]') &&
      visible(el, hideRightRail && !!el.closest(switchRail)),
  )
  if (!next && observer) {
    for (const el of controls) observer.observe(el, { attributes: true })
  }
  return next
}

export function clickControl(control: Element) {
  if (control instanceof HTMLElement) control.click()
  else
    control.dispatchEvent(
      new MouseEvent("click", { bubbles: true, cancelable: true, view: window }),
    )
}

const namedQuality: Record<string, number> = {
  原画: 10000,
  蓝光: 1440,
  超清: 1080,
  高清: 720,
  标清: 540,
  流畅: 360,
  极速: 240,
}

export function qualityRank(text: string) {
  const label = text.replace(/\s/g, "").toUpperCase()
  if (/智能|自动|省流|AUTO|会员|VIP|付费|专享|开通|登录|解锁|不可用|不支持|下载/.test(label))
    return 0
  // Explicit resolutions take precedence over names that vary between player versions.
  const k = label.match(/(?:^|\D)([248])K/)?.[1]
  if (k) return k === "8" ? 4320 : k === "4" ? 2160 : 1440
  const pixels =
    label.match(/(?:^|\D)(\d{3,4})P/) || label.match(/^(4320|2160|1440|1080|720|540|480|360|240)$/)
  if (pixels) return Number(pixels[1])
  const name = label.match(/原画|蓝光|超清|高清|标清|流畅|极速/)
  return name ? (namedQuality[name[0]] ?? 0) : 0
}
