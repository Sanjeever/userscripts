import { GM_addStyle, GM_registerMenuCommand, GM_unregisterMenuCommand } from "$"
import { messages } from "./messages"
import pageCss from "./page.css?raw"
import { preferences, setEnabled, setLocale } from "./preferences"
import { setHandlerBlocking } from "./unlock"

GM_addStyle(pageCss)

const isTopFrame = window.self === window.top
let menuIds: ReturnType<typeof GM_registerMenuCommand>[] = []

function apply() {
  const { enabled } = preferences.getState()
  setHandlerBlocking(enabled)
  document.documentElement?.toggleAttribute("data-copy-unlock", enabled)
}

function renderMenu() {
  const { enabled, locale } = preferences.getState()
  const copy = messages[locale]
  for (const id of menuIds) GM_unregisterMenuCommand(id)

  menuIds = [
    GM_registerMenuCommand(enabled ? `✓ ${copy.enabled}` : copy.enabled, () => {
      setEnabled(!preferences.getState().enabled)
    }),
    GM_registerMenuCommand(copy.switchLanguage, () => {
      setLocale(preferences.getState().locale === "en" ? "zh-CN" : "en")
    }),
  ]
}

apply()
if (isTopFrame) renderMenu()
if (!document.documentElement) {
  document.addEventListener("DOMContentLoaded", apply, { once: true })
}

preferences.subscribe((state, previous) => {
  if (state.enabled !== previous.enabled) apply()
  if (isTopFrame && (state.enabled !== previous.enabled || state.locale !== previous.locale)) {
    renderMenu()
  }
})
