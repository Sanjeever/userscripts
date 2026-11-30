import { GM_addStyle } from "$"
import appearanceCss from "./appearance.css?raw"
import { usePreferences } from "./preferences"

export function startPageAppearance(initiallyEnabled: boolean) {
  const system = matchMedia("(prefers-color-scheme: dark)")
  let root: HTMLElement | undefined
  let enabled = initiallyEnabled
  let nativeTheme: string | null = null
  let appliedTheme: "light" | "dark" | undefined

  function apply() {
    if (!root || !enabled) return

    const { appearance } = usePreferences.getState()
    appliedTheme = appearance === "system" ? (system.matches ? "dark" : "light") : appearance
    if (root.dataset.zhihuEnhancedTheme !== appliedTheme) {
      root.dataset.zhihuEnhancedTheme = appliedTheme
    }
    if (root.getAttribute("data-theme") !== appliedTheme) {
      root.setAttribute("data-theme", appliedTheme)
    }
  }

  const nativeObserver = new MutationObserver(() => {
    if (!root) return

    // Zhihu can set its own theme during hydration or single-page navigation.
    const current = root.getAttribute("data-theme")
    if (current !== appliedTheme) {
      nativeTheme = current
      apply()
    }
  })

  function enable(element: HTMLElement) {
    nativeTheme = element.getAttribute("data-theme")
    nativeObserver.observe(element, { attributes: true, attributeFilter: ["data-theme"] })
    apply()
  }

  function initialize(element: HTMLElement) {
    root = element
    GM_addStyle(appearanceCss)
    if (enabled) enable(element)
  }

  if (document.documentElement) {
    initialize(document.documentElement)
  } else {
    const documentObserver = new MutationObserver(() => {
      if (!document.documentElement) return
      documentObserver.disconnect()
      initialize(document.documentElement)
    })
    documentObserver.observe(document, { childList: true })
  }

  system.addEventListener("change", () => {
    if (usePreferences.getState().appearance === "system") apply()
  })
  usePreferences.subscribe((state, previous) => {
    if (state.appearance !== previous.appearance) apply()
  })

  return (active: boolean) => {
    if (active === enabled) return
    enabled = active
    if (!root) return
    if (active) {
      enable(root)
      return
    }

    nativeObserver.disconnect()
    delete root.dataset.zhihuEnhancedTheme
    if (root.getAttribute("data-theme") === appliedTheme) {
      if (nativeTheme === null) {
        root.removeAttribute("data-theme")
      } else {
        root.setAttribute("data-theme", nativeTheme)
      }
    }
    appliedTheme = undefined
  }
}
