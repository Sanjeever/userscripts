import { snapdom } from "@zumer/snapdom"
import { redactInputs } from "@zumer/snapdom-plugins/redact-inputs"
import { viewportSize, type Rectangle, type Size } from "./geometry"

export const hostId = "userscripts-dom-screenshot"
export type Density = 1 | 2

export type Target =
  | { mode: "element"; element: Element }
  | { mode: "viewport" }
  | { mode: "region"; clip: Rectangle }

export type Snapshot = Awaited<ReturnType<typeof capture>>

export interface Png extends Size {
  blob: Blob
  thumbnail: HTMLCanvasElement
}

const maxPixels = 12_000_000
const maxEdge = 8192
const previewEdge = 1600
let busy = false

export function fitsOutput(size: Size, density: Density) {
  const width = Math.ceil(size.width * density)
  const height = Math.ceil(size.height * density)
  return (
    width > 0 && height > 0 && Math.max(width, height) <= maxEdge && width * height <= maxPixels
  )
}

export function snapshotSize(snapshot: Snapshot): Size {
  return { width: snapshot.meta.targetW, height: snapshot.meta.targetH }
}

export class CaptureError extends Error {
  constructor(readonly code: "targetLost" | "tooLarge" | "decodeFailed" | "busy") {
    super(code)
  }
}

export async function runCaptureJob<T>(job: () => Promise<T>): Promise<T> {
  if (busy) throw new CaptureError("busy")
  busy = true
  try {
    return await job()
  } finally {
    busy = false
  }
}

export async function capture(target: Target) {
  const element = target.mode === "element" ? target.element : document.body
  if (!element.isConnected) throw new CaptureError("targetLost")

  const size =
    target.mode === "element"
      ? element.getBoundingClientRect()
      : target.mode === "region"
        ? target.clip
        : viewportSize()
  if (!fitsOutput(size, 1)) throw new CaptureError("tooLarge")

  return snapdom(element, {
    clip: target.mode === "region" ? target.clip : target.mode === "viewport" ? "viewport" : null,
    dpr: 2,
    exclude: `#${hostId}`,
    fast: false,
    plugins: [redactInputs({ all: true })],
  })
}

export async function renderPng(snapshot: Snapshot, dpr: Density): Promise<Png> {
  if (!fitsOutput(snapshotSize(snapshot), dpr)) throw new CaptureError("tooLarge")

  let blob: Blob
  let bitmap: ImageBitmap
  try {
    blob = await snapshot.toBlob({ format: "png", dpr })
    bitmap = await createImageBitmap(blob)
  } catch (error) {
    // SnapDOM can reject with a DOMException from its rendering iframe.
    if (
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      error.name === "EncodingError"
    ) {
      throw new CaptureError("decodeFailed")
    }
    throw error
  }

  try {
    const { width, height } = bitmap
    const scale = Math.min(1, previewEdge / Math.max(width, height))
    const thumbnail = document.createElement("canvas")
    thumbnail.width = Math.max(1, Math.round(width * scale))
    thumbnail.height = Math.max(1, Math.round(height * scale))
    thumbnail.style.width = `${width / dpr}px`
    const context = thumbnail.getContext("2d")
    if (!context) throw new CaptureError("decodeFailed")
    context.drawImage(bitmap, 0, 0, thumbnail.width, thumbnail.height)
    return { blob, thumbnail, width, height }
  } finally {
    bitmap.close()
  }
}
