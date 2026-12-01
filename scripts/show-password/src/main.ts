import { storageKey } from "@userscripts/core/storage"
import {
  GM_addValueChangeListener,
  GM_getValue,
  GM_registerMenuCommand,
  GM_setValue,
  GM_unregisterMenuCommand,
} from "$"
import { resolveLocale, type Locale } from "@userscripts/core/i18n"
import { createStore } from "zustand/vanilla"
import { listenToPasswordFields } from "./events"
import { messages } from "./messages"
import { resolveRevealMode, revealModes, type RevealMode } from "./visibility"

const modeKey = storageKey("show-password", "mode")
const localeKey = storageKey("show-password", "locale")
const settings = createStore(() => ({
  mode: resolveRevealMode(GM_getValue(modeKey)),
  locale: resolveLocale(GM_getValue(localeKey)),
}))
const setTrigger = listenToPasswordFields(settings.getState().mode)
const isTopFrame = window.self === window.top
let menuIds: ReturnType<typeof GM_registerMenuCommand>[] = []

function setMode(mode: RevealMode) {
  if (settings.getState().mode !== mode) {
    settings.setState({ mode })
  }
}

function setLocale(locale: Locale) {
  if (settings.getState().locale !== locale) {
    settings.setState({ locale })
  }
}

function renderMenu() {
  const { mode, locale } = settings.getState()
  const copy = messages[locale]
  const nextLocale = locale === "en" ? "zh-CN" : "en"

  for (const id of menuIds) {
    GM_unregisterMenuCommand(id)
  }

  menuIds = revealModes.map((option) => {
    const label = option === mode ? `✓ ${copy.modes[option]}` : copy.modes[option]

    return GM_registerMenuCommand(label, () => {
      GM_setValue(modeKey, option)
      setMode(option)
    })
  })
  menuIds.push(
    GM_registerMenuCommand(copy.switchLanguage, () => {
      GM_setValue(localeKey, nextLocale)
      setLocale(nextLocale)
    }),
  )
}

settings.subscribe((current, previous) => {
  if (current.mode !== previous.mode) {
    setTrigger(current.mode)
  }

  if (isTopFrame) {
    renderMenu()
  }
})

GM_addValueChangeListener(modeKey, (_key, _oldValue, value) => {
  setMode(resolveRevealMode(value))
})
GM_addValueChangeListener(localeKey, (_key, _oldValue, value) => {
  setLocale(resolveLocale(value))
})

if (isTopFrame) {
  renderMenu()
}
