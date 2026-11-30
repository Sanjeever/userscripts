import { createPasswordVisibility, type RevealMode } from "./visibility"

function eventField(event: Event): HTMLInputElement | undefined {
  const target = event.composedPath()[0]
  return target instanceof HTMLInputElement ? target : undefined
}

function isClickTrigger(event: MouseEvent, mode: RevealMode): boolean {
  if (!event.isTrusted || event.button !== 0 || event.detail === 0) {
    return false
  }

  if (mode === "double-click") {
    return event.type === "dblclick"
  }

  return event.type === "click" && (event.ctrlKey ? mode === "ctrl-click" : mode === "click")
}

export function listenToPasswordFields(initialMode: RevealMode) {
  let mode = initialMode
  const visibility = createPasswordVisibility()
  const watchedRoots = new WeakSet<ShadowRoot>()

  function concealOnSubmit() {
    visibility.conceal()
  }

  function watchShadowForm(field: HTMLInputElement) {
    const root = field.getRootNode()

    // Submit events stay inside their shadow tree.
    if (root instanceof ShadowRoot && !watchedRoots.has(root)) {
      root.addEventListener("submit", concealOnSubmit, { capture: true })
      watchedRoots.add(root)
    }
  }

  function onClick(event: MouseEvent) {
    if (!isClickTrigger(event, mode)) {
      return
    }

    const field = eventField(event)

    if (field) {
      if (field.type === "password") {
        watchShadowForm(field)
      }

      visibility.toggle(field)
    }
  }

  document.addEventListener(
    "pointerover",
    (event) => {
      if (mode !== "hover" || event.pointerType !== "mouse" || !event.isTrusted) {
        return
      }

      const field = eventField(event)

      if (field?.type === "password") {
        watchShadowForm(field)
        visibility.hover(field)
      }
    },
    { capture: true },
  )

  document.addEventListener(
    "pointerout",
    (event) => {
      if (mode === "hover" && event.pointerType === "mouse") {
        const field = eventField(event)

        if (field) {
          visibility.conceal(field)
        }
      }
    },
    { capture: true },
  )

  document.addEventListener("click", onClick, { capture: true })
  document.addEventListener("dblclick", onClick, { capture: true })

  document.addEventListener(
    "blur",
    (event) => {
      const field = eventField(event)

      if (field) {
        visibility.conceal(field)
      }
    },
    { capture: true },
  )

  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key === "Escape" || (event.key === "Enter" && !event.isComposing)) {
        visibility.conceal()
      }
    },
    { capture: true },
  )

  document.addEventListener("submit", concealOnSubmit, { capture: true })
  document.addEventListener("visibilitychange", () => {
    if (document.hidden) {
      visibility.conceal()
    }
  })
  window.addEventListener("blur", () => visibility.conceal())
  window.addEventListener("pagehide", () => visibility.conceal())

  return (nextMode: RevealMode) => {
    visibility.conceal()
    mode = nextMode
  }
}
