import { GM_registerMenuCommand } from "$"
import { mountUserscript } from "@userscripts/core/mount"
import { createRoot, type Root } from "react-dom/client"
import { CaptureApp } from "./capture-app"
import { messages } from "./messages"
import { usePreferences } from "./preferences"
import stylesheet from "./styles.css?style"

let root: Root | undefined

function open() {
  if (root || !document.body) return

  let initialFocus = document.activeElement
  while (initialFocus?.shadowRoot?.activeElement)
    initialFocus = initialFocus.shadowRoot.activeElement
  const mount = mountUserscript("dom-screenshot", stylesheet.cloneNode(true) as HTMLStyleElement)
  if (!mount) return

  const shadow = mount.getRootNode() as ShadowRoot
  root = createRoot(mount)
  function close() {
    root?.unmount()
    root = undefined
    shadow.host.remove()
    window.removeEventListener("pagehide", close)
    if (initialFocus instanceof HTMLElement && initialFocus.isConnected) {
      initialFocus.focus({ preventScroll: true })
    }
  }
  window.addEventListener("pagehide", close, { once: true })
  root.render(<CaptureApp initialFocus={initialFocus} close={close} />)
}

function shortcut(event: KeyboardEvent) {
  if (
    event.defaultPrevented ||
    event.isComposing ||
    event.repeat ||
    event.code !== "KeyX" ||
    !event.altKey ||
    !event.shiftKey ||
    event.ctrlKey ||
    event.metaKey ||
    root
  )
    return

  const target = event.composedPath()[0]
  if (
    target instanceof HTMLElement &&
    (target.isContentEditable || target.closest("input, textarea, select, [role='textbox']"))
  )
    return

  event.preventDefault()
  open()
}

const initial = usePreferences.getState()
const menu = GM_registerMenuCommand(messages[initial.locale].open, open)
if (initial.shortcut) window.addEventListener("keydown", shortcut)

usePreferences.subscribe((state, previous) => {
  if (state.locale !== previous.locale) {
    GM_registerMenuCommand(messages[state.locale].open, open, { id: menu })
  }
  if (state.shortcut !== previous.shortcut) {
    if (state.shortcut) window.addEventListener("keydown", shortcut)
    else window.removeEventListener("keydown", shortcut)
  }
})
