import { Button } from "@userscripts/ui/components/button"
import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react"
import {
  canvasToBlob,
  createSource,
  fitsOutput,
  renderImage,
  runCaptureJob,
  type Density,
  type ImageFormat,
  type RenderedImage,
  type Snapshot,
  type SourceImage,
} from "./capture"
import { emptyEdit, hasEdits, mapSelection, undoEdit, type EditState, type EditTool } from "./edit"
import type { Point, Rectangle } from "./geometry"
import type { Messages } from "./messages"
import { usePreferences } from "./preferences"

interface Result {
  snapshot: Snapshot
  source: SourceImage
  image: RenderedImage
  density: Density
}

interface PreviewState {
  source: SourceImage
  output: RenderedImage
  density: Density
  format: ImageFormat
  edit: EditState
}

type PreviewRequest = Omit<PreviewState, "output">

interface DragState {
  pointer: number
  tool: EditTool
  canvas: DOMRect
  container: DOMRect
  start: Point
}

const formats = ["png", "jpeg", "webp"] as const
const editTools = ["crop", "rect", "mosaic"] as const satisfies readonly EditTool[]

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function selectionDraft(
  startX: number,
  startY: number,
  endX: number,
  endY: number,
  canvas: DOMRect,
  container: DOMRect,
): Rectangle {
  const clampX = (value: number) => Math.max(canvas.left, Math.min(canvas.right, value))
  const clampY = (value: number) => Math.max(canvas.top, Math.min(canvas.bottom, value))
  const left = Math.min(clampX(startX), clampX(endX)) - container.left
  const top = Math.min(clampY(startY), clampY(endY)) - container.top
  return {
    x: left,
    y: top,
    width: Math.abs(clampX(endX) - clampX(startX)),
    height: Math.abs(clampY(endY) - clampY(startY)),
  }
}

function warningMessages(snapshot: Snapshot | undefined, copy: Messages) {
  const descriptions = new Set<string>()
  for (const { code } of snapshot?.warnings ?? []) {
    if (code === "image-fallback") descriptions.add(copy.missingImages)
    else if (code === "iframe-cross-origin") descriptions.add(copy.missingFrames)
    else descriptions.add(copy.limitedOutput)
  }
  return [...descriptions]
}

export function Preview({
  copy,
  result,
  error,
  reselect,
  close,
}: {
  copy: Messages
  result?: Result
  error?: string
  reselect: () => void
  close: () => void
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const initialAction = useRef<HTMLButtonElement>(null)
  const container = useRef<HTMLDivElement>(null)
  const canvasHost = useRef<HTMLDivElement>(null)
  const download = useRef<HTMLAnchorElement>(null)
  const active = useRef(false)
  const sourceRef = useRef<SourceImage | undefined>(undefined)
  const drag = useRef<DragState | null>(null)
  const [current, setCurrent] = useState<PreviewState | undefined>(
    result
      ? {
          source: result.source,
          output: result.image,
          density: result.density,
          format: "png",
          edit: emptyEdit(),
        }
      : undefined,
  )
  const [tool, setTool] = useState<EditTool | null>(null)
  const [draft, setDraft] = useState<Rectangle | null>(null)
  const [encoding, setEncoding] = useState(false)
  const [clipboard, setClipboard] = useState<"idle" | "writing" | "copied" | "failed">("idle")
  const [exportFailed, setExportFailed] = useState(false)
  const setDensity = usePreferences((state) => state.setDensity)
  const [basename] = useState(
    () => `screenshot-${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}`,
  )

  useLayoutEffect(() => {
    const element = dialog.current
    active.current = true
    element?.showModal()
    initialAction.current?.focus({ preventScroll: true })
    return () => {
      active.current = false
      element?.close()
    }
  }, [])

  useEffect(() => {
    sourceRef.current = current?.source
  }, [current])

  useEffect(
    () => () => {
      sourceRef.current?.bitmap.close()
    },
    [],
  )

  useLayoutEffect(() => {
    if (!current) return
    canvasHost.current?.replaceChildren(current.output.thumbnail)
    const url = URL.createObjectURL(current.output.blob)
    if (download.current) download.current.href = url
    return () => URL.revokeObjectURL(url)
  }, [current])

  useEffect(() => {
    if (clipboard !== "copied") return
    const timer = window.setTimeout(() => setClipboard("idle"), 2000)
    return () => window.clearTimeout(timer)
  }, [clipboard])

  async function rerender(next: PreviewRequest) {
    if (encoding) return
    setEncoding(true)
    setClipboard("idle")
    setExportFailed(false)
    try {
      const output = await runCaptureJob(() => renderImage(next.source, next.edit, next.format))
      if (active.current) setCurrent({ ...next, output })
    } catch {
      if (active.current) setExportFailed(true)
    } finally {
      if (active.current) setEncoding(false)
    }
  }

  function applyEdit(edit: EditState) {
    if (!current) return
    void rerender({
      source: current.source,
      density: current.density,
      format: current.format,
      edit,
    })
  }

  async function chooseDensity(density: Density) {
    if (!result || !current || current.density === density || encoding) return
    setEncoding(true)
    setClipboard("idle")
    setExportFailed(false)
    try {
      const next = await runCaptureJob(async () => {
        const source = await createSource(result.snapshot, density)
        try {
          const output = await renderImage(source, current.edit, current.format)
          return { source, output }
        } catch (error) {
          source.bitmap.close()
          throw error
        }
      })
      if (active.current) {
        current.source.bitmap.close()
        setDensity(density)
        setCurrent({ ...current, source: next.source, output: next.output, density })
      } else {
        next.source.bitmap.close()
      }
    } catch {
      if (active.current) setExportFailed(true)
    } finally {
      if (active.current) setEncoding(false)
    }
  }

  function chooseFormat(format: ImageFormat) {
    if (!current || current.format === format) return
    void rerender({
      source: current.source,
      density: current.density,
      format,
      edit: current.edit,
    })
  }

  async function copyImage() {
    if (!current || encoding || clipboard === "writing") return
    setClipboard("writing")
    try {
      const blob =
        current.format === "png"
          ? current.output.blob
          : await canvasToBlob(current.output.canvas, "image/png")
      await navigator.clipboard.write([new ClipboardItem({ "image/png": blob })])
      if (active.current) setClipboard("copied")
    } catch {
      if (active.current) setClipboard("failed")
    }
  }

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (!tool || !current || encoding || event.button !== 0 || !event.isPrimary) return
    const host = container.current
    const canvas = canvasHost.current?.querySelector("canvas")
    if (!host || !canvas) return
    const canvasRect = canvas.getBoundingClientRect()
    if (
      event.clientX < canvasRect.left ||
      event.clientX > canvasRect.right ||
      event.clientY < canvasRect.top ||
      event.clientY > canvasRect.bottom
    ) {
      return
    }
    const containerRect = host.getBoundingClientRect()
    drag.current = {
      pointer: event.pointerId,
      tool,
      canvas: canvasRect,
      container: containerRect,
      start: { x: event.clientX, y: event.clientY },
    }
    event.currentTarget.setPointerCapture(event.pointerId)
    event.preventDefault()
    setDraft(
      selectionDraft(
        event.clientX,
        event.clientY,
        event.clientX,
        event.clientY,
        canvasRect,
        containerRect,
      ),
    )
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    const currentDrag = drag.current
    if (!currentDrag || currentDrag.pointer !== event.pointerId) return
    setDraft(
      selectionDraft(
        currentDrag.start.x,
        currentDrag.start.y,
        event.clientX,
        event.clientY,
        currentDrag.canvas,
        currentDrag.container,
      ),
    )
  }

  function finishPointer(event: PointerEvent<HTMLDivElement>, canceled: boolean) {
    const currentDrag = drag.current
    if (!currentDrag || currentDrag.pointer !== event.pointerId) return
    drag.current = null
    setDraft(null)
    if (canceled || !current) return

    const { canvas } = currentDrag
    const ratio = (x: number, y: number) => ({
      x: clamp01((x - canvas.left) / canvas.width),
      y: clamp01((y - canvas.top) / canvas.height),
    })
    const rect = mapSelection(
      ratio(currentDrag.start.x, currentDrag.start.y),
      ratio(event.clientX, event.clientY),
      current.edit.crop,
      { width: current.source.width, height: current.source.height },
    )
    if (rect.width < 2 || rect.height < 2) return

    if (currentDrag.tool === "crop") {
      applyEdit({ ...current.edit, crop: rect })
    } else {
      applyEdit({
        ...current.edit,
        shapes: [...current.edit.shapes, { kind: currentDrag.tool, rect }],
      })
    }
  }

  const warnings = warningMessages(result?.snapshot, copy)
  const status = clipboard === "failed" ? copy.copyFailed : exportFailed ? copy.captureFailed : ""
  const visibleWidth = current ? current.output.width / current.density : undefined
  const visibleHeight = current ? current.output.height / current.density : undefined
  const canDouble =
    !!visibleWidth &&
    !!visibleHeight &&
    fitsOutput({ width: visibleWidth, height: visibleHeight }, 2)
  if (current && !canDouble) warnings.unshift(copy.reducedDensity)
  const frameWidth = visibleWidth ? Math.min(832, Math.max(540, visibleWidth + 26)) : 420
  const extension = current?.format === "jpeg" ? "jpg" : (current?.format ?? "png")

  return (
    <dialog
      ref={dialog}
      className="screenshot-preview"
      style={{ width: `min(${frameWidth}px, calc(100% - 24px))` }}
      aria-labelledby="screenshot-title"
      onCancel={(event) => {
        event.preventDefault()
        close()
      }}
    >
      <header className="screenshot-preview-header">
        <h1 id="screenshot-title">{copy.preview}</h1>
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
      </header>
      {current ? (
        <>
          <div className="screenshot-preview-tools" role="toolbar" aria-label={copy.editTools}>
            <div className="screenshot-modes" role="group">
              {editTools.map((option) => (
                <Button
                  key={option}
                  type="button"
                  size="sm"
                  variant="ghost"
                  aria-pressed={tool === option}
                  disabled={encoding}
                  onClick={() => setTool(tool === option ? null : option)}
                >
                  {copy[option]}
                </Button>
              ))}
            </div>
            <Button
              type="button"
              size="sm"
              variant="ghost"
              disabled={encoding || !hasEdits(current.edit)}
              onClick={() => applyEdit(undoEdit(current.edit))}
            >
              {copy.undo}
            </Button>
          </div>
          {tool && <p className="screenshot-edit-hint">{copy.editHint}</p>}
          <div
            ref={container}
            className="screenshot-image"
            data-editing={tool !== null}
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={(event) => finishPointer(event, false)}
            onPointerCancel={(event) => finishPointer(event, true)}
            onLostPointerCapture={(event) => finishPointer(event, true)}
          >
            <div
              ref={canvasHost}
              className="screenshot-canvas"
              role="img"
              aria-label={copy.preview}
              aria-busy={encoding}
            />
            {draft && (
              <div
                aria-hidden="true"
                className="screenshot-edit-draft"
                style={{
                  left: draft.x,
                  top: draft.y,
                  width: draft.width,
                  height: draft.height,
                }}
              />
            )}
          </div>
          <div className="screenshot-preview-footer">
            <div className="screenshot-output">
              <output aria-live="polite">
                {copy.pixels(current.output.width, current.output.height)}
              </output>
              <select
                className="screenshot-format focus-ring"
                aria-label={copy.format}
                value={current.format}
                disabled={encoding || clipboard === "writing"}
                onChange={(event) => {
                  const value = event.currentTarget.value
                  if (value === "png" || value === "jpeg" || value === "webp") {
                    chooseFormat(value)
                  }
                }}
              >
                {formats.map((format) => (
                  <option key={format} value={format}>
                    {copy.formatOptions[format]}
                  </option>
                ))}
              </select>
              <div className="screenshot-density" role="group" aria-label={copy.resolution}>
                {([1, 2] as const).map((density) => (
                  <Button
                    type="button"
                    key={density}
                    size="sm"
                    variant="ghost"
                    aria-pressed={current.density === density}
                    disabled={encoding || clipboard === "writing" || (density === 2 && !canDouble)}
                    title={density === 2 && !canDouble ? copy.reducedDensity : undefined}
                    onClick={() => void chooseDensity(density)}
                  >
                    {density}×
                  </Button>
                ))}
              </div>
            </div>
            <div className="screenshot-actions">
              <Button type="button" size="sm" variant="ghost" onClick={reselect}>
                {copy.reselect}
              </Button>
              <Button asChild size="sm" variant="outline">
                <a
                  ref={download}
                  aria-disabled={encoding}
                  tabIndex={encoding ? -1 : undefined}
                  download={`${basename}.${extension}`}
                  onClick={(event) => {
                    if (encoding) event.preventDefault()
                  }}
                >
                  {copy.download}
                </a>
              </Button>
              <Button
                ref={initialAction}
                type="button"
                size="sm"
                disabled={encoding || clipboard === "writing"}
                onClick={() => void copyImage()}
              >
                {clipboard === "copied"
                  ? copy.copied
                  : clipboard === "writing"
                    ? copy.copying
                    : copy.copy}
              </Button>
            </div>
          </div>
          {warnings.length > 0 && <p className="screenshot-warning">{warnings.join(" ")}</p>}
          <p role="status" className={status ? "screenshot-warning" : "screenshot-sr-only"}>
            {status || (clipboard === "copied" ? copy.copied : "")}
          </p>
        </>
      ) : (
        <div className="screenshot-error">
          <p role="status">{error}</p>
          <Button ref={initialAction} type="button" size="sm" onClick={reselect}>
            {copy.reselect}
          </Button>
        </div>
      )}
    </dialog>
  )
}
