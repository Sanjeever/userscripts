import {
  authorCards,
  authorFollow,
  authorPanel,
  authorTab,
  createBlockControls,
  feedNickname,
  videoAvatar,
} from "./block"
import { commentCard, compact, tabItem } from "./dom"
import { entryGroups, preferences } from "./preferences"
import { ignore } from "./video"

const action = 'a, button, [role="button"], [role="link"]'
const headerArea = "#douyin-header, #douyin-header-menuCt"
const tabsArea = `[role="tablist"], ${commentCard} .semi-tabs-bar`
const playerArea =
  "#video-info-wrap, .xgplayer-video-info-wrap, .video-info-detail, .player-position-box-bottom, " +
  '[data-e2e="video-info"], [data-e2e="feed-video-info"], [data-e2e="detail-video-info"]'
const player = ':is(#slidelist, .douyin-player, .xgplayer, [data-e2e="feed-active-video"])'
const gameMarker = '[data-e2e="game-anchor"], [data-e2e="game-tag"], img[src*="game_center"]'
const shopMarker =
  '[data-e2e="shopping-cart"], [data-e2e="shopping-anchor"], [data-e2e="shop-anchor"], ' +
  '[data-e2e="product-anchor"], .xgplayer-shop-anchor, a[href*="/mall/item/"]'
const shopLabels =
  '[aria-label="购物车"], [aria-label="购物"], [aria-label^="购物|"], [aria-label^="购物｜"]'
const beforeInfo = ":is(span, a, button, div):has(+ #video-info-wrap, + * > #video-info-wrap)"
const belowDescription =
  ':is(.under-title-tag, [data-e2e="video-desc"]) + :is(div, span, a, button, [role="button"])'
const extraWidgets = `${player} :is(${gameMarker}, ${shopMarker}, ${shopLabels}, .under-title-tag, ${belowDescription}, [aria-label="识别画面"])`
// Match both SVG filter references and inline paths used for dynamic AI suggestions.
const aiSymbol = '[filter*="icon_ai_svg" i], [id*="icon_ai_svg" i], use[href*="icon_ai_svg" i]'
const aiIcon = `svg:is(${aiSymbol}), svg:has(${aiSymbol}, path[d^="M5.352 3.497A2.66"])`
const protectedText = `${ignore}, #videoSideCard, [data-e2e="video-author"], [data-e2e="feed-video-nickname"]`

function headerKey(el: Element) {
  for (const text of [el.textContent, el.getAttribute("aria-label"), el.getAttribute("title")]) {
    const label = compact(text).replace(/^NEW|NEW$/gi, "")
    if (/^(充钻石|冲钻石|充值钻石|充抖币)$/.test(label)) return "recharge"
    if (/^(下载)?客户端$/.test(label)) return "client"
    if (label === "壁纸") return "wallpaper"
  }
  const href = el.getAttribute("href") || ""
  if (href.includes("wallpaper")) return "wallpaper"
  if (href.includes("downloadpage")) return "client"
}

type Collector = (area: Element, targets: Set<Element>) => void

export function installPageItems(page: Window & typeof globalThis, liveHost: boolean) {
  let hidden = preferences.getState().hiddenEntries
  let quickBlock = preferences.getState().quickBlock
  const block = liveHost ? undefined : createBlockControls(page, schedule)
  function schedule() {
    if (!pageFrame) pageFrame = requestAnimationFrame(applyPageItems)
  }
  function collectHeader(header: Element, targets: Set<Element>) {
    if (header.querySelector("#douyin-header-menuCt")) return
    for (const el of header.querySelectorAll(
      'a, button, [role="button"], [aria-label], div, span, p',
    )) {
      if (el.closest('form, [role="dialog"], [role="listbox"], [data-e2e*="search"]')) continue
      const key = headerKey(el)
      if (!key || !hidden.has(key)) continue
      // Hide the entire control including its icon and badge, but not adjacent links.
      let item = el
      while (
        item.parentElement &&
        item.parentElement !== header &&
        headerKey(item.parentElement) === key
      ) {
        item = item.parentElement
      }
      targets.add(item)
    }
  }

  const switchedTabs = new WeakSet()
  function collectTabs(list: Element, targets: Set<Element>) {
    const tabs = Array.from(list.querySelectorAll<HTMLElement>(tabItem))
    const label = (tab: Element) =>
      compact(tab.textContent) || compact(tab.getAttribute("aria-label"))
    const comments = tabs.find(
      (tab) =>
        tab.getAttribute("aria-controls")?.startsWith("semiTabPanelcomment") ||
        /^评论(?:[（(]?\d+[）)]?)?$/.test(label(tab)),
    )
    if (
      !comments ||
      (!list.closest(commentCard) &&
        !tabs.some(
          (tab) => /^TA的作品$/i.test(label(tab)) || tab.matches('[aria-controls^="semiTabPanel"]'),
        ))
    )
      return

    for (const tab of tabs) {
      const panel = tab.getAttribute("aria-controls")
      const ai = panel === "semiTabPanelai_card" || label(tab) === "AI"
      const related = panel === "semiTabPanelrelated_card" || label(tab) === "相关推荐"
      const shouldHide = (ai && hidden.has("commentAi")) || (related && hidden.has("related"))
      const selected = tab.matches('[aria-selected="true"], .semi-tabs-tab-active')
      if (!shouldHide || !selected) switchedTabs.delete(tab)
      if (!shouldHide) continue
      // Select comments before hiding the active tab to avoid stranding the user.
      if (selected && !switchedTabs.has(tab)) {
        switchedTabs.add(tab)
        comments.click()
      }
      targets.add(tab)
    }
  }

  function aiButton(svg: Element) {
    const button = svg.closest(action)
    if (button) return button
    // Without button semantics, find the first ancestor containing the prompt text.
    const iconText = compact(svg.textContent)
    for (
      let item = svg.parentElement;
      item && !item.matches(`${playerArea}, ${player}`);
      item = item.parentElement
    ) {
      if (compact(item.textContent) === iconText && !item.matches(belowDescription)) continue

      const arrow = item.nextElementSibling
      if (
        !item.previousElementSibling &&
        arrow &&
        !arrow.nextElementSibling &&
        arrow.matches("svg, span:has(> svg:only-child)") &&
        !compact(arrow.textContent)
      ) {
        return item.parentElement
      }
      return item
    }
  }

  // A shopping widget can use different nodes for the prefix, separator and product name.
  // Work outward from the innermost label to avoid hiding unrelated tags.
  function shoppingWidget(el: Element, text: string, label: string) {
    const marked = el.matches(shopMarker) || /^购物(?:车|[|｜丨].+)?$/.test(label)
    if (!marked) {
      if (!text.startsWith("购物")) return
      if (
        text !== "购物" &&
        !/^购物[|｜丨].+/.test(text) &&
        !Array.from(el.childNodes).some(
          (node) => node instanceof Text && compact(node.data) === "购物",
        )
      )
        return
      if (
        Array.from(el.children).some(
          (child) =>
            child.matches("div, span, a, button") && compact(child.textContent).startsWith("购物"),
        )
      )
        return
    }
    if (
      el.closest(
        'a[href*="/user/"], #relatedVideoCard, #searchSideCard, h1, h2, h3, [data-e2e="living-container"]',
      )
    )
      return
    const button = el.closest(`${shopMarker}, ${action}`)
    if (button) return button
    let prefix
    for (
      let item: Element | null = el;
      item && !item.matches(`${playerArea}, ${player}, .under-title-tag`);
      item = item.parentElement
    ) {
      const content = compact(item.textContent)
      if (!marked && !content.startsWith("购物")) break
      const icons = item.querySelectorAll("img, svg")
      if (icons.length > 1 && prefix) break
      if (marked || (icons.length && content !== "购物")) return item

      if (icons.length) prefix = item
    }
    return prefix
  }

  function collectWidget(el: Element, targets: Set<Element>) {
    if (el.closest(protectedText)) return
    const text = compact(el.textContent)
    const label = compact(el.getAttribute("aria-label") || el.getAttribute("title"))
    if (hidden.has("shoppingCart")) {
      const shop = shoppingWidget(el, text, label)
      if (
        shop &&
        !shop.matches(`${playerArea}, ${player}, .under-title-tag`) &&
        !shop.querySelector(`${playerArea}, ${protectedText}, video, .under-title-tag`) &&
        (!shop.querySelector(action) ||
          (shop.matches(shopMarker) && shop.querySelectorAll(action).length === 1))
      ) {
        targets.add(shop)
        return
      }
    }
    if (!hidden.has("gameTag") && !hidden.has("recognize")) return
    const isAiIcon = el.matches(aiIcon)
    const recognition =
      isAiIcon || text === "识别画面" || /^(?:识别画面|AI识别画面|AI搜索|AI提问|问AI)$/i.test(label)
    const game =
      !isAiIcon &&
      (label === "游戏" || /^游戏[|｜]/.test(text) || text === "游戏" || el.matches(gameMarker))
    if (!(recognition && hidden.has("recognize")) && !(game && hidden.has("gameTag"))) return

    let item = isAiIcon ? aiButton(el) : el.closest(action) || el

    if (game && item && !item.matches(action) && (el.matches("img") || text === "游戏")) {
      const chip = el.closest('[data-e2e="game-anchor"], [data-e2e="game-tag"]')
      item = chip || el.parentElement
      if (!chip && item && !compact(item.textContent)) item = item.parentElement
    }

    if (
      !item ||
      item.matches(`${playerArea}, ${player}`) ||
      item.querySelector(`${playerArea}, ${protectedText}, ${action}, video, .under-title-tag`)
    )
      return
    if (
      game &&
      Array.from(item.children).some(
        (child) => /^游戏[|｜]/.test(compact(child.textContent)) && child.querySelector("img, svg"),
      )
    )
      return
    if (
      game &&
      !item.matches(`${action}, ${gameMarker}`) &&
      !item.querySelector("img, svg") &&
      !/^游戏[|｜]/.test(compact(item.textContent))
    )
      return
    targets.add(item)
  }

  function collectWidgets(info: Element, targets: Set<Element>) {
    if (!info.matches(playerArea)) collectWidget(info, targets)
    for (const el of info.querySelectorAll(
      `${action}, div, span, [aria-label], ${gameMarker}, ${shopMarker}, ${aiIcon}`,
    )) {
      collectWidget(el, targets)
    }
  }

  function collectVideo(info: Element, targets: Set<Element>) {
    collectWidgets(info, targets)
    // Some players put their labels before the video information area.
    if (info.id !== "video-info-wrap") return
    for (const prev of [info.previousElementSibling, info.parentElement?.previousElementSibling]) {
      if (
        prev?.matches("div, span, a, button") &&
        !prev.matches(player) &&
        !prev.querySelector("video")
      ) {
        collectWidgets(prev, targets)
      }
    }
  }

  // Observe only the regions that contain hidden items, and undo stale flags on recycled nodes.
  const { header: headerItems, comments: commentItems, video: videoItems } = entryGroups
  const pageGroups: [readonly string[], string, Collector][] = [
    [headerItems, headerArea, collectHeader],
    [commentItems, tabsArea, collectTabs],
    [videoItems, `${playerArea}, ${extraWidgets}`, collectVideo],
  ]
  let activeGroups: typeof pageGroups = []
  let watchedAreas = "",
    watchedSubtrees = ""
  let pageFrame = 0

  function applyPageItems() {
    pageFrame = 0
    block?.update()
    const targets = new Set<Element>()
    for (const [, selector, collect] of activeGroups) {
      for (const area of document.querySelectorAll(selector)) collect(area, targets)
    }
    for (const old of document.querySelectorAll("[data-dye-suppressed]")) {
      if (!targets.has(old)) old.removeAttribute("data-dye-suppressed")
    }
    for (const target of targets) {
      if (!target.hasAttribute("data-dye-suppressed"))
        target.setAttribute("data-dye-suppressed", "")
    }
  }
  const pageObserver = new MutationObserver((records) => {
    if (pageFrame) return
    if (block?.detached()) {
      pageFrame = requestAnimationFrame(applyPageItems)
      return
    }
    for (const record of records) {
      const at = record.target instanceof Element ? record.target : record.target.parentElement
      if (!at) continue
      if (
        record.attributeName === "class" &&
        !quickBlock &&
        !at.matches(`${playerArea}, .xgplayer-shop-anchor, [data-dye-suppressed]`)
      )
        continue
      const authorChanged =
        quickBlock &&
        ((record.attributeName === "href" &&
          at.querySelector(".author-card-user-name, " + videoAvatar + ", " + feedNickname)) ||
          Array.from(record.removedNodes).some(
            (node) => node instanceof Element && node.matches(videoAvatar + ", " + feedNickname),
          ))
      if (
        authorChanged ||
        at?.closest(watchedAreas) ||
        Array.from(record.addedNodes).some(
          (node) =>
            node instanceof Element &&
            (node.matches(watchedAreas) || node.querySelector(watchedSubtrees)),
        )
      ) {
        pageFrame = requestAnimationFrame(applyPageItems)
        break
      }
    }
  })
  function configurePageItems() {
    pageObserver.disconnect()
    cancelAnimationFrame(pageFrame)
    activeGroups = pageGroups.filter(
      ([items]) => (!liveHost || items === headerItems) && items.some((key) => hidden.has(key)),
    )
    const watchAuthor = quickBlock && !liveHost
    watchedSubtrees = [
      "[data-dye-suppressed]",
      ...activeGroups.map(([, selector]) => selector),
      ...(watchAuthor
        ? [
            authorCards,
            authorPanel,
            authorTab,
            authorFollow,
            ".author-card-user-name",
            videoAvatar,
            feedNickname,
            '[data-e2e="video-author"]',
          ]
        : []),
    ].join(", ")
    watchedAreas = activeGroups.some(([items]) => items === videoItems)
      ? `${watchedSubtrees}, ${beforeInfo}`
      : watchedSubtrees
    if (activeGroups.length || watchAuthor) {
      pageObserver.observe(document.body, {
        subtree: true,
        childList: true,
        characterData: true,
        attributes: true,
        attributeFilter: [
          "id",
          "data-e2e",
          "aria-label",
          "aria-controls",
          "aria-selected",
          "href",
          "title",
          "src",
          ...(watchAuthor ? ["aria-labelledby", "aria-hidden", "aria-pressed", "hidden"] : []),
          ...(watchAuthor || hidden.has("shoppingCart") ? ["class"] : []),
          ...(hidden.has("recognize") ? ["filter", "d"] : []),
        ],
      })
    }
    applyPageItems()
  }
  configurePageItems()

  preferences.subscribe((state, previous) => {
    if (
      state.hiddenEntries !== previous.hiddenEntries ||
      state.quickBlock !== previous.quickBlock
    ) {
      hidden = state.hiddenEntries
      quickBlock = state.quickBlock
      configurePageItems()
    } else if (state.locale !== previous.locale) block?.update()
  })
}
