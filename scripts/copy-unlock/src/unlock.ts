export const blockedEvents = ["copy", "cut", "contextmenu", "selectstart"] as const

export function stopPageHandler(event: Pick<Event, "stopImmediatePropagation">) {
  // Let the browser keep the native action while skipping site event handlers.
  event.stopImmediatePropagation()
}

export function setHandlerBlocking(
  enabled: boolean,
  target: Pick<Window, "addEventListener" | "removeEventListener"> = window,
) {
  for (const type of blockedEvents) {
    if (enabled) target.addEventListener(type, stopPageHandler, true)
    else target.removeEventListener(type, stopPageHandler, true)
  }
}
