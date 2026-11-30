import { Button } from "@userscripts/ui/components/button"
import { useEffect, useLayoutEffect, useRef, useState } from "react"
import {
  fitsOutput,
  renderPng,
  runCaptureJob,
  snapshotSize,
  type Density,
  type Png,
  type Snapshot,
} from "./capture"
import type { Messages } from "./messages"
import { usePreferences } from "./preferences"

interface Result {
  snapshot: Snapshot
  png: Png
  density: Density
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
  const image = useRef<HTMLDivElement>(null)
  const download = useRef<HTMLAnchorElement>(null)
  const active = useRef(false)
  const [output, setOutput] = useState(result)
  const [encoding, setEncoding] = useState<Density>()
  const [clipboard, setClipboard] = useState<"idle" | "writing" | "copied" | "failed">("idle")
  const [exportFailed, setExportFailed] = useState(false)
  const setDensity = usePreferences((state) => state.setDensity)
  const [filename] = useState(
    () => `screenshot-${new Date().toISOString().slice(0, 19).replaceAll(":", "-")}.png`,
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

  useLayoutEffect(() => {
    if (!output) return
    image.current?.replaceChildren(output.png.thumbnail)
    const url = URL.createObjectURL(output.png.blob)
    if (download.current) download.current.href = url
    return () => URL.revokeObjectURL(url)
  }, [output])

  useEffect(() => {
    if (clipboard !== "copied") return
    const timer = window.setTimeout(() => setClipboard("idle"), 2000)
    return () => window.clearTimeout(timer)
  }, [clipboard])

  async function chooseDensity(density: Density) {
    if (!output || output.density === density || encoding) return
    setEncoding(density)
    setClipboard("idle")
    setExportFailed(false)
    try {
      const png = await runCaptureJob(() => renderPng(output.snapshot, density))
      if (active.current) {
        setDensity(density)
        setOutput({ ...output, density, png })
      }
    } catch {
      if (active.current) setExportFailed(true)
    } finally {
      if (active.current) setEncoding(undefined)
    }
  }

  async function copyImage() {
    if (!output || encoding || clipboard === "writing") return
    setClipboard("writing")
    try {
      await navigator.clipboard.write([new ClipboardItem({ "image/png": output.png.blob })])
      if (active.current) setClipboard("copied")
    } catch {
      if (active.current) setClipboard("failed")
    }
  }

  const warnings = warningMessages(output?.snapshot, copy)
  const status = clipboard === "failed" ? copy.copyFailed : exportFailed ? copy.captureFailed : ""
  const canDouble = output && fitsOutput(snapshotSize(output.snapshot), 2)
  if (output && !canDouble) warnings.unshift(copy.reducedDensity)
  const frameWidth = output
    ? Math.min(832, Math.max(540, snapshotSize(output.snapshot).width + 26))
    : 420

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
      {output ? (
        <>
          <div
            ref={image}
            className="screenshot-image"
            role="img"
            aria-label={copy.preview}
            aria-busy={!!encoding}
          />
          <div className="screenshot-preview-footer">
            <div className="screenshot-output">
              <output aria-live="polite">{copy.pixels(output.png.width, output.png.height)}</output>
              <div className="screenshot-density" role="group" aria-label={copy.resolution}>
                {([1, 2] as const).map((density) => (
                  <Button
                    type="button"
                    key={density}
                    size="sm"
                    variant="ghost"
                    aria-pressed={output.density === density}
                    disabled={
                      !!encoding || clipboard === "writing" || (density === 2 && !canDouble)
                    }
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
                  aria-disabled={!!encoding}
                  tabIndex={encoding ? -1 : undefined}
                  download={filename}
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
                disabled={!!encoding || clipboard === "writing"}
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
