import { isLocale, localeLabels } from "@userscripts/core/i18n"
import { Button } from "@userscripts/ui/components/button"
import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from "react"
import type { Target } from "./capture"
import {
  boundedRectangle,
  nudgeRectangle,
  pageRectangle,
  viewportSize,
  type Point,
  type Rectangle,
} from "./geometry"
import type { Messages } from "./messages"
import { usePreferences } from "./preferences"

interface PickerProps {
  copy: Messages
  mode: Target["mode"]
  setMode: (mode: Target["mode"]) => void
  initialFocus: Element | null
  close: () => void
  confirm: (target: Target) => void
}

interface Candidate {
  leaf: Element
  element: Element
  rect: Rectangle
}

type Drag =
  | { kind: "new"; pointer: number; from: Point; previous: Rectangle | null }
  | { kind: "move" | "resize"; pointer: number; from: Point; original: Rectangle }

const modes = ["element", "viewport", "region"] as const
const directions = {
  ArrowUp: { x: 0, y: -1 },
  ArrowDown: { x: 0, y: 1 },
  ArrowLeft: { x: -1, y: 0 },
  ArrowRight: { x: 1, y: 0 },
}

function parentOf(element: Element): Element | null {
  const root = element.getRootNode()
  return (
    element.assignedSlot ?? element.parentElement ?? (root instanceof ShadowRoot ? root.host : null)
  )
}

function candidateFor(leaf: Element, element = leaf): Candidate | null {
  const { x, y, width, height } = element.getBoundingClientRect()
  return element.isConnected && width > 0 && height > 0
    ? { leaf, element, rect: { x, y, width, height } }
    : null
}

function hitPage(surface: HTMLElement, point: Point): Element | null {
  // Let the browser hit-test through the shield without dispatching a page click.
  surface.style.pointerEvents = "none"
  try {
    let element = document.elementFromPoint(point.x, point.y)
    while (element?.shadowRoot) {
      const root: ShadowRoot & { elementFromPoint?: (x: number, y: number) => Element | null } =
        element.shadowRoot
      const inner = root.elementFromPoint?.(point.x, point.y)
      if (!inner || inner.getRootNode() !== root) break
      element = inner
    }
    return element?.getRootNode() === surface.getRootNode() ? null : element
  } finally {
    surface.style.removeProperty("pointer-events")
  }
}

function dragRectangle(drag: Drag, point: Point) {
  if (drag.kind === "new") return boundedRectangle(drag.from, point, viewportSize())
  return nudgeRectangle(
    drag.original,
    { x: point.x - drag.from.x, y: point.y - drag.from.y },
    viewportSize(),
    drag.kind === "resize",
  )
}

export function Picker({ copy, mode, setMode, initialFocus, close, confirm }: PickerProps) {
  const overlay = useRef<HTMLDivElement>(null)
  const surface = useRef<HTMLDivElement>(null)
  const settings = useRef<HTMLDetailsElement>(null)
  const pointer = useRef<Point | null>(null)
  const frame = useRef<number>(0)
  const drag = useRef<Drag | null>(null)
  const [candidate, setCandidate] = useState(() => candidateFor(initialFocus ?? document.body))
  const [region, setRegion] = useState<Rectangle | null>(null)
  const [dragging, setDragging] = useState(false)
  const [keyboardSelecting, setKeyboardSelecting] = useState(false)
  const locale = usePreferences((state) => state.locale)
  const shortcut = usePreferences((state) => state.shortcut)
  const setLocale = usePreferences((state) => state.setLocale)
  const setShortcut = usePreferences((state) => state.setShortcut)

  useLayoutEffect(() => {
    const layer = overlay.current
    layer?.showPopover?.()
    surface.current?.focus({ preventScroll: true })
    function onEscape(event: globalThis.KeyboardEvent) {
      if (event.key !== "Escape" || event.isComposing) return
      event.preventDefault()
      event.stopPropagation()
      if (settings.current?.open) {
        settings.current.open = false
        settings.current.querySelector("summary")?.focus()
      } else {
        close()
      }
    }
    window.addEventListener("keydown", onEscape, true)
    return () => {
      window.removeEventListener("keydown", onEscape, true)
      layer?.hidePopover?.()
    }
  }, [close])

  useLayoutEffect(() => {
    function refresh() {
      cancelAnimationFrame(frame.current)
      frame.current = requestAnimationFrame(() => {
        if (mode === "element") {
          const leaf =
            pointer.current && surface.current ? hitPage(surface.current, pointer.current) : null
          setCandidate((current) => {
            if (leaf && leaf !== current?.leaf) return candidateFor(leaf)
            return current && candidateFor(current.leaf, current.element)
          })
        }
        if (mode === "region") {
          setRegion(
            (rect) =>
              rect &&
              boundedRectangle(
                rect,
                { x: rect.x + rect.width, y: rect.y + rect.height },
                viewportSize(),
              ),
          )
        }
      })
    }
    window.addEventListener("scroll", refresh, { capture: true, passive: true })
    window.addEventListener("resize", refresh)
    return () => {
      cancelAnimationFrame(frame.current)
      window.removeEventListener("scroll", refresh, true)
      window.removeEventListener("resize", refresh)
    }
  }, [mode])

  function changeMode(next: Target["mode"]) {
    if (mode === next) return
    setMode(next)
    setKeyboardSelecting(false)
    pointer.current = null
    surface.current?.focus({ preventScroll: true })
  }

  function captureSelection() {
    if (mode === "element" && candidate) confirm({ mode, element: candidate.element })
    if (mode === "viewport") confirm({ mode })
    if (mode === "region" && region && region.width >= 1 && region.height >= 1 && !dragging) {
      confirm({ mode, clip: pageRectangle(region, { x: window.scrollX, y: window.scrollY }) })
    }
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (mode === "viewport" || !event.isPrimary) return
    if (keyboardSelecting) setKeyboardSelecting(false)
    const point = { x: event.clientX, y: event.clientY }
    pointer.current = point
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => {
      if (mode === "element" && surface.current) {
        const leaf = hitPage(surface.current, point)
        setCandidate((current) =>
          leaf === current?.leaf ? current : leaf ? candidateFor(leaf) : null,
        )
      }
      if (drag.current) setRegion(dragRectangle(drag.current, point))
    })
  }

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (mode !== "region" || event.button !== 0 || !event.isPrimary || settings.current?.open)
      return
    const from = { x: event.clientX, y: event.clientY }
    const pointer = event.pointerId
    const right = region && region.x + region.width
    const bottom = region && region.y + region.height
    if (
      region &&
      right !== null &&
      bottom !== null &&
      Math.abs(from.x - right) <= 12 &&
      Math.abs(from.y - bottom) <= 12
    ) {
      drag.current = { kind: "resize", pointer, from, original: region }
    } else if (
      region &&
      right !== null &&
      bottom !== null &&
      from.x > region.x &&
      from.x < right &&
      from.y > region.y &&
      from.y < bottom
    ) {
      drag.current = { kind: "move", pointer, from, original: region }
    } else {
      drag.current = { kind: "new", pointer, from, previous: region }
    }
    event.currentTarget.setPointerCapture(pointer)
    setDragging(true)
  }

  function finishDrag(event: PointerEvent<HTMLDivElement>, canceled: boolean) {
    const current = drag.current
    if (!current || current.pointer !== event.pointerId) return
    drag.current = null
    cancelAnimationFrame(frame.current)
    setDragging(false)
    const rect = dragRectangle(current, { x: event.clientX, y: event.clientY })
    const previous = current.kind === "new" ? current.previous : current.original
    setRegion(canceled || rect.width < 3 || rect.height < 3 ? previous : rect)
  }

  function onKey(event: KeyboardEvent<HTMLDivElement>) {
    if (event.target !== surface.current || event.nativeEvent.isComposing) return
    if (event.key === "Enter") {
      event.preventDefault()
      captureSelection()
      return
    }
    if (mode === "element" && candidate && (event.key === "ArrowUp" || event.key === "ArrowDown")) {
      event.preventDefault()
      setKeyboardSelecting(true)
      if (event.key === "ArrowUp") {
        for (let element = parentOf(candidate.element); element; element = parentOf(element)) {
          const next = candidateFor(candidate.leaf, element)
          if (next) {
            setCandidate(next)
            break
          }
        }
      } else if (candidate.element === candidate.leaf) {
        const children = (candidate.element.shadowRoot ?? candidate.element).children
        for (const child of children) {
          const next = candidateFor(child)
          if (next) {
            setCandidate(next)
            break
          }
        }
      } else {
        let child: Element | null = candidate.leaf
        while (child && parentOf(child) !== candidate.element) child = parentOf(child)
        if (child) setCandidate(candidateFor(candidate.leaf, child) ?? candidate)
      }
    }
    if (mode === "region" && Object.hasOwn(directions, event.key)) {
      event.preventDefault()
      setKeyboardSelecting(true)
      const bounds = viewportSize()
      const direction = directions[event.key as keyof typeof directions]
      const step = event.altKey ? 10 : 1
      const initial =
        region ??
        boundedRectangle(
          { x: bounds.width / 4, y: bounds.height / 4 },
          { x: bounds.width * 0.75, y: bounds.height * 0.75 },
          bounds,
        )
      setRegion(
        nudgeRectangle(
          initial,
          { x: direction.x * step, y: direction.y * step },
          bounds,
          event.shiftKey,
        ),
      )
    }
  }

  const hint =
    mode === "element" ? copy.elementHint : mode === "region" ? copy.regionHint : copy.viewportHint
  const rect = mode === "element" ? candidate?.rect : mode === "region" ? region : null
  const canCapture =
    mode === "viewport" ||
    (mode === "element" && candidate) ||
    (mode === "region" && region && region.width >= 1 && region.height >= 1 && !dragging)

  return (
    <div ref={overlay} popover="manual" className="screenshot-layer" onKeyDown={onKey}>
      <div
        ref={surface}
        tabIndex={0}
        role="group"
        aria-label={copy[mode]}
        aria-describedby="screenshot-hint"
        className="screenshot-surface"
        data-mode={mode}
        onPointerMove={onPointerMove}
        onPointerDown={startDrag}
        onPointerUp={(event) => finishDrag(event, false)}
        onPointerCancel={(event) => finishDrag(event, true)}
        onLostPointerCapture={(event) => finishDrag(event, true)}
        onClick={(event) => {
          event.stopPropagation()
          if (settings.current?.open) {
            settings.current.open = false
            return
          }
          if (mode !== "element" || !surface.current || event.button !== 0) return
          const hit = hitPage(surface.current, { x: event.clientX, y: event.clientY })
          const target = hit === candidate?.leaf ? candidate.element : hit
          if (target && candidateFor(target)) confirm({ mode, element: target })
        }}
      />
      {rect && (
        <div
          aria-hidden="true"
          className="screenshot-selection"
          data-region={mode === "region"}
          style={{ left: rect.x, top: rect.y, width: rect.width, height: rect.height }}
        >
          <span className="screenshot-measure" data-inside={rect.y < 32}>
            {mode === "element" && candidate && <code>{candidate.element.localName}</code>}
            {copy.pixels(Math.round(rect.width), Math.round(rect.height))}
          </span>
        </div>
      )}
      <span role="status" className="screenshot-sr-only">
        {keyboardSelecting && rect && (
          <>
            {mode === "element" && candidate?.element.localName}{" "}
            {copy.pixels(Math.round(rect.width), Math.round(rect.height))}
          </>
        )}
      </span>
      <div className="screenshot-controls">
        <div className="screenshot-control-row">
          <div className="screenshot-modes" role="group" aria-label={copy.modes}>
            {modes.map((option) => (
              <Button
                key={option}
                type="button"
                size="sm"
                variant="ghost"
                aria-pressed={mode === option}
                onClick={() => changeMode(option)}
              >
                {copy[option]}
              </Button>
            ))}
          </div>
          <Button type="button" size="sm" disabled={!canCapture} onClick={captureSelection}>
            {copy.capture}
          </Button>
          <details ref={settings} className="screenshot-settings">
            <summary className="focus-ring" aria-label={copy.settings} title={copy.settings}>
              ···
            </summary>
            <div className="screenshot-settings-sheet">
              <label>
                {copy.language}
                <select
                  className="focus-ring"
                  value={locale}
                  onChange={(event) => {
                    if (isLocale(event.target.value)) setLocale(event.target.value)
                  }}
                >
                  {Object.entries(localeLabels).map(([value, label]) => (
                    <option key={value} value={value} lang={value}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                <input
                  type="checkbox"
                  className="focus-ring"
                  checked={shortcut}
                  onChange={(event) => setShortcut(event.target.checked)}
                />
                {copy.shortcut} <kbd>Alt+Shift+X</kbd>
              </label>
            </div>
          </details>
          <Button
            type="button"
            size="sm"
            variant="ghost"
            className="screenshot-close"
            aria-label={copy.close}
            title={copy.close}
            onClick={close}
          >
            ×
          </Button>
        </div>
        <span id="screenshot-hint" className="screenshot-hint">
          {hint}
        </span>
      </div>
    </div>
  )
}
