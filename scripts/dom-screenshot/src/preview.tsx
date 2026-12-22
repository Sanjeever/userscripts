import { Button } from "@userscripts/ui/components/button"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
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
}

const formats = ["png", "jpeg", "webp"] as const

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
  const image = useRef<HTMLDivElement>(null)
  const download = useRef<HTMLAnchorElement>(null)
  const active = useRef(false)
  const sourceRef = useRef<SourceImage | undefined>(undefined)
  const [current, setCurrent] = useState<PreviewState | undefined>(
    result
      ? { source: result.source, output: result.image, density: result.density, format: "png" }
      : undefined,
  )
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
    image.current?.replaceChildren(current.output.thumbnail)
    const url = URL.createObjectURL(current.output.blob)
    if (download.current) download.current.href = url
    return () => URL.revokeObjectURL(url)
  }, [current])

  useEffect(() => {
    if (clipboard !== "copied") return
    const timer = window.setTimeout(() => setClipboard("idle"), 2000)
    return () => window.clearTimeout(timer)
  }, [clipboard])

  async function chooseDensity(density: Density) {
    if (!result || !current || current.density === density || encoding) return
    setEncoding(true)
    setClipboard("idle")
    setExportFailed(false)
    try {
      const next = await runCaptureJob(async () => {
        const source = await createSource(result.snapshot, density)
        try {
          const output = await renderImage(source, current.format)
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

  async function chooseFormat(format: ImageFormat) {
    if (!current || current.format === format || encoding) return
    setEncoding(true)
    setClipboard("idle")
    setExportFailed(false)
    try {
      const output = await runCaptureJob(() => renderImage(current.source, format))
      if (active.current) setCurrent({ ...current, output, format })
    } catch {
      if (active.current) setExportFailed(true)
    } finally {
      if (active.current) setEncoding(false)
    }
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

  const warnings = warningMessages(result?.snapshot, copy)
  const status = clipboard === "failed" ? copy.copyFailed : exportFailed ? copy.captureFailed : ""
  const visibleWidth = current ? current.output.width / current.density : undefined
  const visibleHeight = current ? current.output.height / current.density : undefined
  const canDouble =
    !!result &&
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
          <div
            ref={image}
            className="screenshot-image"
            role="img"
            aria-label={copy.preview}
            aria-busy={encoding}
          />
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
                    void chooseFormat(value)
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
