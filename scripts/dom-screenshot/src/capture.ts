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

export type ImageFormat = "png" | "jpeg" | "webp"

export const imageTypes = {
  png: "image/png",
  jpeg: "image/jpeg",
  webp: "image/webp",
} as const satisfies Record<ImageFormat, string>

export interface SourceImage {
  bitmap: ImageBitmap
  width: number
  height: number
  density: Density
}

export interface RenderedImage extends Size {
  blob: Blob
  thumbnail: HTMLCanvasElement
  canvas: HTMLCanvasElement
  format: ImageFormat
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

function isDecodeError(error: unknown) {
  // SnapDOM can reject with a DOMException from its rendering iframe.
  return (
    typeof error === "object" && error !== null && "name" in error && error.name === "EncodingError"
  )
}

export async function createSource(snapshot: Snapshot, density: Density): Promise<SourceImage> {
  let blob: Blob
  let bitmap: ImageBitmap
  try {
    blob = await snapshot.toBlob({ format: "png", dpr: density })
    bitmap = await createImageBitmap(blob)
  } catch (error) {
    if (isDecodeError(error)) throw new CaptureError("decodeFailed")
    throw error
  }

  const { width, height } = snapshotSize(snapshot)
  return { bitmap, width, height, density }
}

export function canvasToBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality?: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new CaptureError("decodeFailed"))
      },
      type,
      quality,
    )
  })
}

export async function renderImage(
  source: SourceImage,
  format: ImageFormat,
): Promise<RenderedImage> {
  const { width: logicalWidth, height: logicalHeight, density } = source
  if (!fitsOutput({ width: logicalWidth, height: logicalHeight }, density)) {
    throw new CaptureError("tooLarge")
  }

  const width = Math.max(1, Math.round(logicalWidth * density))
  const height = Math.max(1, Math.round(logicalHeight * density))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")
  if (!context) throw new CaptureError("decodeFailed")
  if (format === "jpeg") {
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, width, height)
  }
  context.drawImage(source.bitmap, 0, 0, width, height)
  return finishImage(canvas, width, height, density, format)
}

export async function finishImage(
  canvas: HTMLCanvasElement,
  width: number,
  height: number,
  density: Density,
  format: ImageFormat,
): Promise<RenderedImage> {
  const blob = await canvasToBlob(canvas, imageTypes[format], format === "png" ? undefined : 0.92)
  const scale = Math.min(1, previewEdge / Math.max(width, height))
  const thumbnail = document.createElement("canvas")
  thumbnail.width = Math.max(1, Math.round(width * scale))
  thumbnail.height = Math.max(1, Math.round(height * scale))
  thumbnail.style.width = `${width / density}px`
  const context = thumbnail.getContext("2d")
  if (!context) throw new CaptureError("decodeFailed")
  context.drawImage(canvas, 0, 0, thumbnail.width, thumbnail.height)
  return { blob, thumbnail, canvas, width, height, format }
}
