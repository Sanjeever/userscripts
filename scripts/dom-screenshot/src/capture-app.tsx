import { Button } from "@userscripts/ui/components/button"
import { useEffect, useRef, useState } from "react"
import {
  capture,
  CaptureError,
  createSource,
  fitsOutput,
  renderImage,
  runCaptureJob,
  snapshotSize,
  type Density,
  type RenderedImage,
  type Snapshot,
  type SourceImage,
  type Target,
} from "./capture"
import { emptyEdit } from "./edit"
import { messages } from "./messages"
import { Picker } from "./picker"
import { usePreferences } from "./preferences"
import { Preview } from "./preview"

type CaptureMessage = "targetLost" | "tooLarge" | "decodeFailed" | "busy" | "captureFailed"

type View =
  | { stage: "pick" }
  | { stage: "capture"; target: Target; density: Density }
  | {
      stage: "preview"
      snapshot: Snapshot
      source: SourceImage
      image: RenderedImage
      density: Density
    }
  | { stage: "error"; message: CaptureMessage }

export function CaptureApp({
  initialFocus,
  close,
}: {
  initialFocus: Element | null
  close: () => void
}) {
  const locale = usePreferences((state) => state.locale)
  const density = usePreferences((state) => state.density)
  const copy = messages[locale]
  const [mode, setMode] = useState<Target["mode"]>("element")
  const [view, setView] = useState<View>({ stage: "pick" })
  const progress = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (view.stage !== "capture") return
    const request = view
    let active = true
    progress.current?.focus({ preventScroll: true })
    void runCaptureJob(async () => {
      const snapshot = await capture(request.target)
      if (!active) return
      const density = fitsOutput(snapshotSize(snapshot), request.density) ? request.density : 1
      const source = await createSource(snapshot, density)
      if (!active) {
        source.bitmap.close()
        return
      }
      const image = await renderImage(source, emptyEdit(), "png")
      if (active) setView({ stage: "preview", snapshot, source, image, density })
      else source.bitmap.close()
    }).catch((error: unknown) => {
      if (active)
        setView({
          stage: "error",
          message: error instanceof CaptureError ? error.code : "captureFailed",
        })
    })
    return () => {
      active = false
    }
  }, [view])

  return (
    <div className="screenshot-app" lang={locale}>
      {view.stage === "pick" && (
        <Picker
          copy={copy}
          mode={mode}
          setMode={setMode}
          initialFocus={initialFocus}
          close={close}
          confirm={(target) => setView({ stage: "capture", target, density })}
        />
      )}
      {view.stage === "capture" && (
        <div
          className="screenshot-progress"
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.stopPropagation()
              close()
            }
          }}
        >
          <span role="status">{copy.capturing}</span>
          <Button ref={progress} type="button" variant="ghost" size="sm" onClick={close}>
            {copy.cancel}
          </Button>
        </div>
      )}
      {(view.stage === "preview" || view.stage === "error") && (
        <Preview
          copy={copy}
          result={
            view.stage === "preview"
              ? {
                  snapshot: view.snapshot,
                  source: view.source,
                  image: view.image,
                  density: view.density,
                }
              : undefined
          }
          error={view.stage === "error" ? copy[view.message] : undefined}
          reselect={() => setView({ stage: "pick" })}
          close={close}
        />
      )}
    </div>
  )
}
