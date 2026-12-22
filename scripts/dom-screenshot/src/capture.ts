import { snapdom } from "@zumer/snapdom"
import { redactInputs } from "@zumer/snapdom-plugins/redact-inputs"
import { visibleSize, type EditState, type Shape } from "./edit"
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

function mosaicRegion(
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  block: number,
) {
  const columns = Math.max(1, Math.ceil(width / block))
  const rows = Math.max(1, Math.ceil(height / block))
  const sample = document.createElement("canvas")
  sample.width = columns
  sample.height = rows
  const sampleContext = sample.getContext("2d")
  if (!sampleContext) return
  sampleContext.imageSmoothingEnabled = false
  sampleContext.drawImage(context.canvas, x, y, width, height, 0, 0, columns, rows)
  context.save()
  context.imageSmoothingEnabled = false
  context.drawImage(sample, 0, 0, columns, rows, x, y, width, height)
  context.restore()
}

function drawShape(
  context: CanvasRenderingContext2D,
  shape: Shape,
  crop: Rectangle,
  scaleX: number,
  scaleY: number,
  width: number,
  height: number,
) {
  const shapeX = (shape.rect.x - crop.x) * scaleX
  const shapeY = (shape.rect.y - crop.y) * scaleY
  const left = Math.max(0, shapeX)
  const top = Math.max(0, shapeY)
  const right = Math.min(width, shapeX + shape.rect.width * scaleX)
  const bottom = Math.min(height, shapeY + shape.rect.height * scaleY)
  if (right - left < 1 || bottom - top < 1) return

  if (shape.kind === "mosaic") {
    mosaicRegion(context, left, top, right - left, bottom - top, Math.max(6, 12 * scaleX))
    return
  }

  const line = Math.max(2, Math.round(3 * scaleX))
  const lineWidth = Math.max(1, right - left - line)
  const lineHeight = Math.max(1, bottom - top - line)
  const offset = line / 2
  context.save()
  context.lineWidth = line + 2
  context.strokeStyle = "rgba(255, 255, 255, 0.92)"
  context.strokeRect(left + offset, top + offset, lineWidth, lineHeight)
  context.lineWidth = line
  context.strokeStyle = "#e5484d"
  context.strokeRect(left + offset, top + offset, lineWidth, lineHeight)
  context.restore()
}

export async function renderImage(
  source: SourceImage,
  edit: EditState,
  format: ImageFormat,
): Promise<RenderedImage> {
  const { width: logicalWidth, height: logicalHeight, density } = source
  const size = visibleSize({ width: logicalWidth, height: logicalHeight }, edit.crop)
  if (!fitsOutput(size, density)) {
    throw new CaptureError("tooLarge")
  }

  const width = Math.max(1, Math.round(size.width * density))
  const height = Math.max(1, Math.round(size.height * density))
  const canvas = document.createElement("canvas")
  canvas.width = width
  canvas.height = height
  const context = canvas.getContext("2d")
  if (!context) throw new CaptureError("decodeFailed")
  if (format === "jpeg") {
    context.fillStyle = "#ffffff"
    context.fillRect(0, 0, width, height)
  }

  const crop = edit.crop ?? { x: 0, y: 0, width: logicalWidth, height: logicalHeight }
  const scaleX = source.bitmap.width / logicalWidth
  const scaleY = source.bitmap.height / logicalHeight
  context.drawImage(
    source.bitmap,
    crop.x * scaleX,
    crop.y * scaleY,
    crop.width * scaleX,
    crop.height * scaleY,
    0,
    0,
    width,
    height,
  )
  for (const shape of edit.shapes) {
    drawShape(context, shape, crop, scaleX, scaleY, width, height)
  }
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
