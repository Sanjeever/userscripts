import { commentCard, liveNav, nav, outerNav, tabItem, withNav } from "./dom"
import { slides, switchRail } from "./video"

const folded = `${withNav}[data-dye-folded]`
const menuLink = ':is([data-e2e="douyin-navigation"] a[href], #dye-settings-button)'
const slideMs = 180
const commentBar = `:is(
    ${commentCard} :is([role="tablist"], .semi-tabs-bar),
    [role="tablist"]:has([aria-controls^="semiTabPanelcomment"])
  )`
const tabRow = `:is(${commentBar}, ${commentBar} *):has(> ${tabItem})`

// Only site elements and the controls inserted into them need page-level rules.
export const pageStyles = `
    ${folded}, ${folded}[data-dye-live] body {
      --navigation-width: 0px !important;
      --navigation-expend-width: 0px !important;
    }
    ${folded}:not([data-dye-slide]) ${nav} {
      display: none !important;
    }
    ${folded} :is(#douyin-header, #douyin-right-container) {
      box-sizing: border-box !important;
      left: 0 !important;
      margin-left: 0 !important;
      width: 100% !important;
    }
    ${folded} #douyin-right-container, ${folded}[data-dye-live] main.live-main {
      flex-grow: 1 !important;
      min-width: 0 !important;
    }
    /* Leave space for the native back button in live rooms. */
    ${withNav}[data-dye-live] [data-dye-live-return] {
      margin-inline-start: 48px !important;
    }
    /* Live rooms opened from Following use separate fixed layers for the menu and logo. */
    ${liveNav} ${nav} [data-dye-nav-restore~="left"] { left: 0 !important }
    ${liveNav} #douyin-navigation > a[data-dye-nav-restore~="left"] { left: var(--dye-logo-left, 0px) !important }
    /* Undo stale fullscreen widths without changing Douyin’s own fold setting. */
    @media (min-width: 1240px) {
      ${liveNav}[fold]:not([data-dye-folded]):has(body[nav-fold="false"] #douyin-navigation [data-dye-nav-restore~="left"]) {
        --navigation-width: 160px !important;
        --navigation-expend-width: 160px !important;
      }
    }
    ${liveNav} [data-dye-nav-restore~="offset"] { transform: none !important; translate: none !important }
    ${liveNav} [data-dye-nav-restore~="display"] { display: block !important }
    ${liveNav} [data-e2e="douyin-navigation"][data-dye-nav-restore~="display"] {
      display: flex !important; flex-direction: column !important;
    }
    ${liveNav} [data-dye-nav-restore~="visible"] { visibility: visible !important; opacity: 1 !important }

    /* Keep the menu width stable while releasing its flex space. */
    html[data-dye-slide] :is(${nav}, #douyin-header, #douyin-right-container, #dye-toggle) {
      transition: none !important;
    }
    html[data-dye-slide]:not([data-dye-slide="measure"]) ${outerNav} {
      --navigation-width: var(--dye-nav-size) !important;
      --navigation-expend-width: var(--dye-nav-size) !important;
      box-sizing: border-box !important;
      width: var(--dye-nav-size) !important;
      flex: 0 0 var(--dye-nav-size) !important;
      pointer-events: none !important;
    }
    html[data-dye-slide][data-dye-folded] ${outerNav} {
      translate: -100% 0 !important;
      margin-right: calc(-1 * var(--dye-nav-size)) !important;
    }
    html[data-dye-slide] #dye-toggle[aria-expanded="true"] {
      left: calc(var(--dye-nav-size) + 10px);
    }
    html[data-dye-slide="moving"] :is(${outerNav}, #douyin-header, #douyin-right-container, #dye-toggle) {
      transition-property: translate, margin-right, margin-left, left, width !important;
      transition-duration: ${slideMs}ms !important;
      transition-timing-function: cubic-bezier(.22, .72, .24, 1) !important;
    }
    /* Hide only the outer video rail. */
    html[data-dye-hide-right-rail] ${slides},
    html[data-dye-hide-right-rail] ${slides} :is(.fullscreen_capture_feedback, .page-recommend-container) {
      padding-right: 0 !important;
      margin-right: 0 !important;
    }
    html[data-dye-hide-right-rail] ${switchRail} {
      visibility: hidden !important;
      pointer-events: none !important;
    }

    /* Use the same highlight for native navigation links and the settings trigger. */
    html[data-dye-styled] ${menuLink} {
      border-radius: 12px;
      transition: background-color .16s, box-shadow .16s;
    }
    html[data-dye-styled] ${menuLink}:is(
      :hover, :focus-visible, [aria-current="page"], [aria-current="true"], [aria-selected="true"]
    ), html[data-dye-styled] #dye-settings-button[aria-expanded="true"] {
      background-image: linear-gradient(105deg, #20dfd71c, #ff416c12);
      box-shadow: inset 3px 0 #27d8d1;
    }

    #dye-toggle {
      all: unset;
      display: none;
      box-sizing: border-box;
      position: fixed;
      z-index: 1001;
      top: 11px;
      left: calc(var(--navigation-width, 160px) + 10px);
      width: 34px;
      height: 34px;
      place-items: center;
      border-radius: 9px;
      color: #c4c7d4;
      cursor: pointer;
      transition: background-color .16s, color .16s;
    }
    ${withNav} #dye-toggle {
      display: grid;
    }
    /* Anchor the toggle to the actual sidebar width, including compact mode. */
    @supports (left: anchor(right)) {
      ${outerNav} {
        anchor-name: --dye-nav;
      }
      #dye-toggle {
        position-anchor: --dye-nav;
        left: calc(anchor(right, var(--navigation-width, 160px)) + 10px);
      }
    }
    #dye-toggle[aria-expanded="false"] {
      left: 12px;
    }
    #dye-toggle:is(:hover, :focus-visible) {
      background-color: #ffffff14;
      color: #fff;
    }
    #dye-toggle:focus-visible {
      outline: 2px solid #43dfd5;
      outline-offset: 2px;
    }
    #dye-toggle svg {
      width: 24px; height: 24px;
      fill: none; stroke: currentColor; stroke-width: 1.7;
      stroke-linecap: round; stroke-linejoin: round;
      transition: transform .12s;
    }
    #dye-toggle:active svg { transform: scale(.92) }
    #dye-toggle path:last-child { transform-origin: 15px 12px; stroke-width: 2 }
    #dye-toggle[aria-expanded="false"] path:last-child { transform: scaleX(-1) }
    #dye-toggle:is(:hover, :focus-visible) path:last-child { stroke: #55e4d8 }
    html:fullscreen #dye-toggle,
    html:has(:fullscreen, .xgplayer-is-fullscreen, .xgplayer-is-cssfullscreen) #dye-toggle {
      display: none !important;
    }
    @media (prefers-reduced-motion: reduce) {
      #dye-toggle, #dye-toggle svg, html[data-dye-styled] ${menuLink} {
        transition: none;
      }
    }
    html [data-dye-suppressed] { display: none !important }
    ${tabRow} {
      display: flex !important;
      flex-flow: row nowrap !important;
      justify-content: flex-start !important;
      column-gap: 48px !important;
      min-width: 0 !important;
      overflow-x: auto;
      scrollbar-width: none;
    }
    ${tabRow} > ${tabItem} {
      flex: none !important;
      width: auto !important;
      min-width: 0 !important;
      margin-inline: 0 !important;
      padding-inline: 0 !important;
      white-space: nowrap !important;
    }
    body #dye-quick-block {
      display: inline-flex; align-items: center; justify-content: center; gap: 4px;
      box-sizing: border-box; flex: none; align-self: center; height: 32px; width: 88px;
      margin: 0 8px 0 auto; padding: 0 6px; border-radius: 8px;
      border: 0; background: #373944; color: #f5f5f7; text-decoration: none;
      font: 600 15px/1 system-ui, "Microsoft YaHei", sans-serif;
      white-space: nowrap; cursor: pointer; transition: background-color .15s;
    }
    body #dye-quick-block span { color: inherit; font: inherit; text-decoration: none }
    body #dye-quick-block svg {
      width: 1em; height: 1em; stroke: currentColor; stroke-width: 2; fill: none;
    }
    body #dye-quick-block:enabled:is(:hover, :focus-visible) { background: #474955 }
    body #dye-quick-block:enabled:active { background: #2b2d37 }
    body #dye-quick-block:focus-visible { outline: 2px solid currentColor; outline-offset: 2px }
    body #dye-quick-block:disabled { opacity: .65; cursor: not-allowed }
    body #dye-quick-block:disabled svg { display: none }
    body #dye-quick-block[aria-busy=true] { cursor: progress }
    body #dye-quick-block + * { margin-inline-start: 0 !important }
    @media (max-width: 1280px) {
      body #dye-quick-block { width: 72px; margin-right: 5px }
    }
    ${nav} [data-dye-hidden=""] { display: none !important }
    /* Keep the native settings icon in its toolbar slot. */
    ${nav} [data-dye-hidden="slot"] {
      visibility: hidden !important;
      pointer-events: none !important;
    }
    ${nav} [data-dye-docked] { margin-block-start: auto !important }
    [data-dye-lock] { overflow-y: hidden !important; overscroll-behavior-y: contain }
    #dye-settings-button {
      all: unset;
      box-sizing: border-box;
      display: flex;
      align-items: center;
      justify-content: flex-start;
      align-self: center;
      gap: var(--dye-row-gap, 14px);
      margin: 2px auto;
      padding-inline-start: var(--dye-row-inset, 18px);
      flex: none;
      width: min(100%, var(--dye-row-width, 128px));
      height: var(--dye-row-height, 40px);
      font: 500 var(--dye-row-font, 16px)/1.2 system-ui, "Microsoft YaHei", sans-serif;
      white-space: nowrap;
      color: #bfc0ca;
      border-radius: 12px;
      cursor: pointer;
    }
    #dye-settings-button svg {
      width: var(--dye-icon, 20px); height: var(--dye-icon, 20px); flex: none; fill: none; stroke: currentColor;
      stroke-width: 1.8; stroke-linecap: round; stroke-linejoin: round;
    }
    #dye-settings-button span { min-width: 0; overflow: hidden; text-overflow: ellipsis }
    #dye-settings-button:lang(en) span { font-size: 12px; white-space: normal; overflow-wrap: anywhere }
    #dye-settings-button[data-compact] { justify-content: center; padding: 0 }
    #dye-settings-button[data-compact] span { display: none }
    #dye-settings-button:is(:hover, :focus-visible, [aria-expanded="true"]) {
      color: #fff; background-color: #ffffff18;
    }
      #dye-live-settings-button {
        all: unset; display: inline-grid; place-items: center; flex: none;
        width: 26px; height: 26px; margin-left: 6px; border-radius: 50%;
        background: #ffffff18; color: #f5f6fd; cursor: pointer; pointer-events: auto;
        align-self: center; vertical-align: middle;
      }
      #dye-live-settings-button:is(:hover, :focus-visible, [aria-expanded="true"]) {
        color: #55e4d8; background: #ffffff2b;
      }
      #dye-live-settings-button:focus-visible { outline: 2px solid #55e4d8 }
      #dye-live-settings-button svg {
        width: 16px; height: 16px; fill: none; stroke: currentColor;
        stroke-width: 2; stroke-linecap: round; stroke-linejoin: round;
      }
      /* Keep the button that reopens chat. */
      html[data-dye-live~="activities"] #room_info_bar > div:has(.__leftContainer) + div > :not(.chat_room_fold, :has(.chat_room_fold)),
      html[data-dye-live~="activities"] #HeaderRightLayout:not(:has(.chat_room_fold, #room_info_bar)),
      html[data-dye-live~="tray"] :is(#GiftTrayLayout, .GiftTrayPlugin, [data-e2e="gift-tray"]),
      html[data-dye-live~="bar"] :is(#BottomLayout, #giftPanelEntrance, #GiftMenuLayout, [data-e2e="gifts-container"]),
      html[data-dye-live~="chat"] [data-dye-gift] { display: none !important }
`
