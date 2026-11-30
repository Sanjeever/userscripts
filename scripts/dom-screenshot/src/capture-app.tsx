import { Button } from "@userscripts/ui/components/button"
import { useEffect, useRef, useState } from "react"
import {
  capture,
  CaptureError,
  fitsOutput,
  renderPng,
  runCaptureJob,
  snapshotSize,
  type Density,
  type Png,
  type Snapshot,
  type Target,
} from "./capture"
import { messages, type Messages } from "./messages"
import { Picker } from "./picker"
import { usePreferences } from "./preferences"
import { Preview } from "./preview"

type View =
  | { stage: "pick" }
  | { stage: "capture"; target: Target; density: Density }
  | { stage: "preview"; snapshot: Snapshot; png: Png; density: Density }
  | { stage: "error"; message: keyof Omit<Messages, "pixels"> }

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
      const png = await renderPng(snapshot, density)
      if (active) setView({ stage: "preview", snapshot, png, density })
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
          result={view.stage === "preview" ? view : undefined}
          error={view.stage === "error" ? copy[view.message] : undefined}
          reselect={() => setView({ stage: "pick" })}
          close={close}
        />
      )}
    </div>
  )
}
