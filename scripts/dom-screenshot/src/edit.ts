import type { Point, Rectangle, Size } from "./geometry"

export type EditTool = "crop" | "rect" | "mosaic"
export type ShapeKind = "rect" | "mosaic"

export interface Shape {
  kind: ShapeKind
  rect: Rectangle
}

export interface EditState {
  crop: Rectangle | null
  shapes: Shape[]
}

export function emptyEdit(): EditState {
  return { crop: null, shapes: [] }
}

export function hasEdits(edit: EditState) {
  return edit.crop !== null || edit.shapes.length > 0
}

export function undoEdit(edit: EditState): EditState {
  if (edit.shapes.length > 0) return { ...edit, shapes: edit.shapes.slice(0, -1) }
  if (edit.crop) return { ...edit, crop: null }
  return edit
}

export function visibleSize(size: Size, crop: Rectangle | null): Size {
  return crop ? { width: crop.width, height: crop.height } : size
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

// Maps a normalized selection inside the visible image back to source pixel coordinates.
export function mapSelection(
  start: Point,
  end: Point,
  view: Rectangle | null,
  bounds: Size,
): Rectangle {
  const originX = view?.x ?? 0
  const originY = view?.y ?? 0
  const width = view?.width ?? bounds.width
  const height = view?.height ?? bounds.height
  const left = originX + clamp01(Math.min(start.x, end.x)) * width
  const top = originY + clamp01(Math.min(start.y, end.y)) * height
  const right = originX + clamp01(Math.max(start.x, end.x)) * width
  const bottom = originY + clamp01(Math.max(start.y, end.y)) * height
  return { x: left, y: top, width: right - left, height: bottom - top }
}
