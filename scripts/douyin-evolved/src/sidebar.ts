import { icon, liveNav, nav, outerNav, withNav } from "./dom"
import { t } from "./messages"
import { preferences, setPreference } from "./preferences"
import { visible } from "./video"

// Match Douyin's own labels even when the script UI is in English.
const entries: Record<string, [string, string]> = {
  featured: ["精选", ".tab-discover"],
  ai: ["AI 抖音", '[class*="tab-aisearch"], .tab-ai-search'],
  live: ["直播", ".tab-live"],
  cinema: ["放映厅", ".tab-vs"],
  drama: ["短剧", ".tab-series"],
  games: ["小游戏", ".tab-microgame"],
}
const entryNames = Object.fromEntries(Object.entries(entries).map(([key, [name]]) => [key, name]))
const names = new Map(
  Object.entries(entryNames).map(([key, name]) => [name.replace(/\s/g, ""), key]),
)

type Rows = Map<Element, string | undefined>

export function installSidebar(launcher: HTMLButtonElement, liveHost: boolean) {
  const root = document.documentElement
  let slideAnimation: Animation | undefined
  let collapsed = preferences.getState().collapsed
  new ResizeObserver(() => {
    launcher.toggleAttribute("data-compact", launcher.offsetWidth < 100)
  }).observe(launcher)

  const button = document.createElement("button")
  button.id = "dye-toggle"
  button.type = "button"
  button.append(
    icon(
      "M6 4h12a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H6a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3ZM9 4v16",
      "M16.5 9l-3 3 3 3",
    ),
  )
  button.setAttribute("aria-keyshortcuts", "Alt+\\")

  function render() {
    const { styled, hideRightRail } = preferences.getState()
    root.toggleAttribute("data-dye-folded", collapsed)
    root.toggleAttribute("data-dye-styled", styled)
    root.toggleAttribute("data-dye-hide-right-rail", hideRightRail)

    const label = collapsed ? t().expand : t().collapse
    button.setAttribute("aria-expanded", String(!collapsed))
    button.setAttribute("aria-label", label)

    button.title = label + " (Alt + \\)"
  }

  function finishSlide() {
    slideAnimation = undefined
    root.removeAttribute("data-dye-slide")
    root.style.removeProperty("--dye-nav-size")
  }

  function prepareSlide() {
    if (slideAnimation) return
    const panel = document.querySelector<HTMLElement>(outerNav)
    if (
      !panel ||
      !button.getAnimations ||
      document.hidden ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return
    // Measure the actual sidebar, including compact mode, before applying the transition.
    root.setAttribute("data-dye-slide", "measure")
    root.removeAttribute("data-dye-folded")
    // Restore the native width after leaving fullscreen.
    if (collapsed && root.hasAttribute("data-dye-live")) applySidebar()
    const width = panel.getBoundingClientRect().width
    root.setAttribute("data-dye-slide", "prepare")
    root.toggleAttribute("data-dye-folded", collapsed)
    if (!width) return finishSlide()
    root.style.setProperty("--dye-nav-size", width + "px")
    // Commit the initial frame before enabling transitions.
    void panel.offsetWidth
    root.setAttribute("data-dye-slide", "moving")
  }

  function toggle() {
    if (document.fullscreenElement || !root.matches(withNav)) return
    prepareSlide()
    collapsed = !collapsed
    render()
    if (root.hasAttribute("data-dye-slide")) {
      // Complete the current transition even if the user reverses it mid-flight.
      const motion = button
        .getAnimations()
        .find((a) => "transitionProperty" in a && a.transitionProperty === "left")
      slideAnimation = motion
      if (motion) {
        const done = () => {
          if (slideAnimation === motion) finishSlide()
        }
        motion.finished.then(done, done)
      } else finishSlide()
    }
    if (!collapsed) refreshSidebar()
    setPreference("collapsed", collapsed)
  }

  render()
  if (!liveHost) document.body.append(button)
  button.addEventListener("click", (event) => {
    toggle()

    if (event.detail > 0) button.blur()
  })

  document.addEventListener("keydown", (event) => {
    if (
      event.code !== "Backslash" ||
      !event.altKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.metaKey ||
      event.repeat ||
      event.defaultPrevented ||
      event.isComposing
    )
      return
    const target = event.composedPath()[0]
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.closest('input, textarea, select, [role="textbox"]'))
    )
      return
    if (!button.getClientRects().length) return
    event.preventDefault()
    toggle()
  })

  function updateSidebarPage(modals: Element[]) {
    const blocked =
      !liveHost &&
      (/\/search(?:\/|$)/.test(location.pathname) ||
        !!new URLSearchParams(location.search).get("modal_id") ||
        modals.some((el) => !el.closest('[hidden], [aria-hidden="true"]') && visible(el)))
    if (root.hasAttribute("data-dye-no-sidebar") === blocked) return
    if (slideAnimation) finishSlide()
    root.toggleAttribute("data-dye-no-sidebar", blocked)
    // Keep the saved fold state when search or a detail overlay temporarily covers the sidebar.
    if (!blocked) refreshSidebar()
  }

  // Icon-only toolbars sometimes omit the survey button. Keep the settings slot untouched.
  function findTools(sidebar: Element) {
    const survey = sidebar.querySelector("#btn-feelgood")
    const panel =
      survey?.closest('#panel-menu, [role="toolbar"]') ||
      sidebar.querySelector("#panel-menu") ||
      sidebar.querySelector('[role="toolbar"]')
    const group = survey?.parentElement || panel
    const candidates = group
      ? [group, ...group.children]
      : Array.from(sidebar.querySelectorAll('button, [role="button"]'), (el) => el.parentElement)
    for (const parent of new Set(candidates)) {
      if (!parent) continue
      const icons = Array.from(parent.children).filter(
        (el) => el !== launcher && (el === survey || el.querySelector("svg")),
      )
      const threeTools = !survey && panel?.id === "panel-menu" && icons.length === 3
      if ((!threeTools && icons.length !== 4) || (survey && icons[3] !== survey)) continue
      if (
        !group &&
        !icons.every((el) => el.matches('button, [role="button"]') && !el.textContent.trim())
      )
        continue
      const firstLabel = icons[0]!.getAttribute("aria-label") || icons[0]!.getAttribute("title")
      if (firstLabel && !/设置|setting/i.test(firstLabel)) continue
      const [, more, help, feedback] = icons
      return { bar: panel || parent, items: { more, help, feedback } }
    }
    return {
      bar: panel,
      items: {
        more: panel?.querySelector('[aria-label="关于"], [title="关于"]'),
        help: panel?.querySelector('[aria-label*="反馈"], [title*="反馈"]'),
        feedback: survey,
      },
    }
  }

  function findRows(menu: Element) {
    const rows: Rows = new Map()
    let hasProfile = false
    const selectors = Object.values(entries).map(([, selector]) => selector)
    const clickable = 'a, button, [role="menuitem"], [role="link"], [role="button"]'
    const always = ".tab-recommend,.tab-follow,.tab-friend,.tab-user_self"
    for (const el of menu.querySelectorAll(
      [clickable, ...selectors, always, "span", "li"].join(","),
    )) {
      if (el.closest("#panel-menu, #dye-settings-button, footer")) continue
      const name = (
        el.getAttribute("aria-label") ||
        el.getAttribute("title") ||
        el.textContent
      ).replace(/\s/g, "")
      const key = names.get(name) || Object.keys(entries).find((k) => el.matches(entries[k]![1]))
      if (!key && !/^(推荐|关注|朋友|我的)\d*\+?$/.test(name) && !el.matches(always)) continue
      let item = el.closest(clickable) || el
      if (item === menu || !menu.contains(item)) continue
      if (/^我的\d*\+?$/.test(name) || el.matches(".tab-user_self")) hasProfile = true
      // Hide a single-child wrapper with its link so it cannot leave a clickable gap.
      while (
        item.parentElement !== menu &&
        item.parentElement?.childElementCount === 1 &&
        item.parentElement.matches("div, li")
      )
        item = item.parentElement
      if (key || !rows.has(item)) rows.set(item, key)
    }
    return { rows, hasProfile }
  }

  let launcherRow: Element | undefined
  let pendingPosition:
    | { anchor: Element; position: string; expired?: boolean; timer?: number }
    | undefined
  const rowResize = new ResizeObserver(refreshSidebar)
  function resetPlacement() {
    clearTimeout(pendingPosition?.timer)
    pendingPosition = undefined
  }

  function placeLauncher(menu: Element, rows: Rows, hasProfile: boolean) {
    // Insert after the last visible link, before separators and legal information.
    const candidates = Array.from(rows.keys())
      .reverse()
      .filter((row) => !row.closest("[data-dye-hidden]"))
    const last = candidates.find((row) => {
      const rect = row.getBoundingClientRect()
      return rect.width > 0 && rect.height > 0
    })
    // Avoid inserting a button inside a clickable ancestor.
    let anchor = last
    for (
      let parent = last?.parentElement;
      parent && parent !== menu;
      parent = parent.parentElement
    ) {
      if (rows.has(parent)) anchor = parent
    }
    // Watch the last row until its width is measurable.
    const target = anchor || candidates[0]
    if (launcherRow !== target) {
      rowResize.disconnect()
      launcherRow = target
      if (target) rowResize.observe(target)
    }
    if (!last || !anchor) {
      resetPlacement()
      if (!target || launcher.getClientRects().length) launcher.remove()
      return
    }
    const link = anchor.querySelector('a, [role="link"]') || last
    const rect = link.getBoundingClientRect()
    if (!menu.contains(launcher)) {
      if (document.readyState === "loading") return
      // Wait for a stable row before the initial mount to avoid shifting during hydration.
      const position = [rect.bottom, rect.width, rect.height].map(Math.round).join(",")
      if (pendingPosition?.anchor !== anchor || pendingPosition.position !== position) {
        resetPlacement()
        pendingPosition = { anchor, position }
        refreshSidebar()
        return
      }
      // Icon-only navigation may never provide a profile label.
      const links = (anchor.parentElement ?? menu).querySelectorAll<HTMLElement>(
        'a[href], [role="link"], [role="menuitem"]',
      )
      const incomplete =
        !hasProfile ||
        Array.from(links).some(
          (el) =>
            !el.title &&
            !el.getAttribute("aria-label") &&
            !el.textContent.trim() &&
            !el.closest("[data-dye-hidden], #panel-menu, footer") &&
            !candidates.some((row) => row.contains(el)),
        )
      if (incomplete && !pendingPosition.expired) {
        const positionState = pendingPosition
        pendingPosition.timer ??= window.setTimeout(() => {
          positionState.expired = true
          refreshSidebar()
        }, 300)
        return
      }
    }
    resetPlacement()
    if (anchor.nextElementSibling !== launcher) anchor.after(launcher)

    // Match the neighboring row, falling back to CSS defaults for compact navigation.
    const glyph = link.querySelector("svg")?.getBoundingClientRect()
    const label = Array.from(link.querySelectorAll("span")).find(
      (el) => el.textContent.trim() && el.offsetWidth,
    )
    const setSize = (name: string, value: number | undefined, min: number, max: number) => {
      if (value !== undefined && value >= min && value <= max)
        launcher.style.setProperty(name, value + "px")
      else launcher.style.removeProperty(name)
    }
    setSize("--dye-row-width", rect.width, 32, 250)
    setSize("--dye-row-height", rect.height, 32, 56)
    setSize("--dye-icon", glyph?.width, 14, 26)
    setSize("--dye-row-inset", glyph && glyph.left - rect.left, 0, 40)
    setSize(
      "--dye-row-gap",
      label && glyph && label.getBoundingClientRect().left - glyph.right,
      6,
      24,
    )
    setSize("--dye-row-font", label && parseFloat(getComputedStyle(label).fontSize), 12, 18)
  }

  function hideCompliance(sidebar: Element, rows: Rows, bar: Element | null) {
    const sections = new Set(sidebar.querySelectorAll('[data-e2e^="nav-compliance"], footer'))
    const legal =
      /京公网安备|ICP备|营业执照|广播电视节目制作|信息网络传播|网络文化经营|增值电信业务|违法和不良信息举报|网络谣言曝光台/
    const walker = document.createTreeWalker(sidebar, NodeFilter.SHOW_TEXT)
    while (walker.nextNode()) {
      const { nodeValue, parentElement } = walker.currentNode
      if (parentElement && nodeValue && legal.test(nodeValue)) sections.add(parentElement)
    }
    // Merge adjacent legal labels, stopping at native navigation and tools.
    const protectedNodes = [launcher, bar, ...rows.keys()].filter(
      (node): node is Element => node !== null,
    )
    const safe = (node: Element) =>
      node !== sidebar &&
      !node.matches(nav) &&
      !protectedNodes.some((el) => node.contains(el)) &&
      !node.querySelector('nav, #panel-menu, #btn-feelgood, a[href*="from_nav="], [class*="tab-"]')
    for (let section of sections) {
      if (!safe(section)) continue
      while (section.parentElement && safe(section.parentElement)) section = section.parentElement
      const pane = section.parentElement
      if (!pane) continue
      const inToolbar =
        bar &&
        (bar.contains(section) ||
          (pane.contains(bar) && !Array.from(rows.keys()).some((row) => pane.contains(row))))
      section.setAttribute("data-dye-hidden", inToolbar ? "slot" : "")
    }

    // Keep scrolling enabled in short windows.
    const scrollers = new Set<HTMLElement>()
    for (const row of rows.keys()) {
      for (let el = row.parentElement; el && sidebar.contains(el); el = el.parentElement) {
        scrollers.add(el)
      }
    }
    for (const el of scrollers) {
      if (!/^(auto|scroll)$/.test(getComputedStyle(el).overflowY) || !el.clientHeight) continue
      const bottom = el.getBoundingClientRect().top + el.clientHeight
      const fits = protectedNodes.every(
        (node) =>
          !el.contains(node) || node.getBoundingClientRect().bottom + el.scrollTop <= bottom + 1,
      )
      if (fits) {
        el.scrollTop = 0
        el.setAttribute("data-dye-lock", "")
      }
    }
  }

  let sidebar: Element | null = null
  let pendingFrame = 0
  function restoreLiveNavigation(sidebar: Element, menu: Element, rows: Rows) {
    // Reset layout fixes before measuring the current layout.
    for (const el of sidebar.querySelectorAll("[data-dye-nav-restore]"))
      el.removeAttribute("data-dye-nav-restore")
    root.style.removeProperty("--dye-logo-left")
    if (!root.matches(liveNav)) return

    // Only repair shared containers, never individual menu entries.
    const links = Array.from(rows.keys()).filter((el) => !el.closest("[data-dye-hidden]"))
    let group = links.length > 1 ? (links[0]?.parentElement ?? menu) : menu
    while (group !== menu && !links.every((link) => group.contains(link)))
      group = group.parentElement ?? menu
    const layers = []
    for (let el: Element | null = group; el && el !== sidebar; el = el.parentElement)
      layers.push(el)
    const logo = sidebar.querySelector(":scope > a")
    if (logo) layers.push(logo)
    for (const el of layers) {
      const style = getComputedStyle(el)
      const fixes = []
      if (style.position === "fixed" && parseFloat(style.left) < 0) {
        fixes.push("left")
      }
      if (el !== logo) {
        if (style.display === "none") fixes.push("display")
        if (style.visibility === "hidden" || style.opacity === "0") fixes.push("visible")
        const moved =
          (style.transform && style.transform !== "none") ||
          (style.translate && style.translate !== "none")
        if (moved && el.getBoundingClientRect().right <= 0) {
          fixes.push("offset")
        }
      }
      if (fixes.length) el.setAttribute("data-dye-nav-restore", fixes.join(" "))
    }
    if (logo?.hasAttribute("data-dye-nav-restore")) {
      const gap = (sidebar.getBoundingClientRect().width - logo.getBoundingClientRect().width) / 2
      root.style.setProperty("--dye-logo-left", Math.max(0, gap) + "px")
    }
  }

  function applySidebar() {
    if (!sidebar?.isConnected) return
    const menu = sidebar.querySelector('[data-e2e="douyin-navigation"]') || sidebar
    const { bar, items } = findTools(sidebar)
    const { hiddenEntries: hidden, hideFiling } = preferences.getState()
    for (const copy of sidebar.querySelectorAll("#dye-settings-button")) {
      if (copy !== launcher) copy.remove()
    }
    for (const el of sidebar.querySelectorAll(
      "[data-dye-hidden], [data-dye-lock], [data-dye-docked]",
    )) {
      el.removeAttribute("data-dye-hidden")
      el.removeAttribute("data-dye-lock")
      el.removeAttribute("data-dye-docked")
    }
    sidebar.removeAttribute("data-dye-lock")
    const { rows, hasProfile } = findRows(menu)
    for (const [item, key] of rows) {
      if (key && hidden.has(key)) item.setAttribute("data-dye-hidden", "")
    }
    for (const [key, item] of Object.entries(items)) {
      if (item && hidden.has(key)) item.setAttribute("data-dye-hidden", "slot")
    }
    restoreLiveNavigation(sidebar, menu, rows)
    for (const divider of menu.querySelectorAll('hr, [role="separator"]')) {
      let sibling = divider.nextElementSibling
      while (sibling?.hasAttribute("data-dye-hidden")) sibling = sibling.nextElementSibling
      if (!sibling || sibling.matches('hr, [role="separator"]'))
        divider.setAttribute("data-dye-hidden", "")
    }
    placeLauncher(menu, rows, hasProfile)
    if (hideFiling) {
      bar?.setAttribute("data-dye-docked", "")
      hideCompliance(sidebar, rows, bar)
    }
  }

  function refreshSidebar() {
    if (pendingFrame) return
    pendingFrame = requestAnimationFrame(() => {
      pendingFrame = 0
      applySidebar()
    })
  }
  const sidebarObserver = new MutationObserver((records) => {
    if (launcher.isConnected && launcher.previousElementSibling !== launcherRow) launcher.remove()
    // Ignore style changes caused by aligning the settings trigger.
    if (
      records.some(
        (record) =>
          record.attributeName !== "style" ||
          (record.target !== launcher &&
            (!launcher.isConnected || root.hasAttribute("data-dye-live"))),
      )
    )
      refreshSidebar()
  })
  function mountSidebar() {
    if (sidebar?.isConnected && button.isConnected) return
    if (slideAnimation) finishSlide()
    sidebarObserver.disconnect()
    rowResize.disconnect()
    launcherRow = undefined
    resetPlacement()
    sidebar = document.getElementById("douyin-navigation") || document.querySelector(nav)
    if (!sidebar) return
    if (!button.isConnected) document.body.append(button)
    applySidebar()
    sidebarObserver.observe(sidebar, {
      subtree: true,
      childList: true,
      characterData: true,
      attributes: true,
      attributeFilter: ["class", "style", "hidden", "data-e2e", "aria-label", "title", "id"],
    })
    sidebarObserver.observe(root, { attributeFilter: ["fold"] })
    sidebarObserver.observe(document.body, { attributeFilter: ["nav-fold"] })
  }
  new MutationObserver(mountSidebar).observe(document.body, {
    childList: true,
    subtree: true,
    attributeFilter: ["id", "data-e2e"],
  })
  if (document.readyState === "loading")
    document.addEventListener("DOMContentLoaded", refreshSidebar, { once: true })
  window.addEventListener("resize", () => {
    if (slideAnimation) finishSlide()
    refreshSidebar()
  })

  preferences.subscribe((state, previous) => {
    if (
      state.locale !== previous.locale ||
      state.styled !== previous.styled ||
      state.hideRightRail !== previous.hideRightRail
    )
      render()
    if (state.hiddenEntries !== previous.hiddenEntries || state.hideFiling !== previous.hideFiling)
      applySidebar()
  })
  mountSidebar()
  return { toggle, updateSidebarPage, refreshSidebar, finishSlide }
}
