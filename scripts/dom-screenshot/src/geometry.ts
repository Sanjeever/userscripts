export interface Point {
  x: number
  y: number
}

export interface Size {
  width: number
  height: number
}

export interface Rectangle extends Point, Size {}

export function viewportSize(): Size {
  return {
    width: document.documentElement.clientWidth,
    height: document.documentElement.clientHeight,
  }
}

export function boundedRectangle(start: Point, end: Point, bounds: Size): Rectangle {
  const left = Math.max(0, Math.min(bounds.width, Math.min(start.x, end.x)))
  const top = Math.max(0, Math.min(bounds.height, Math.min(start.y, end.y)))
  const right = Math.max(left, Math.min(bounds.width, Math.max(start.x, end.x)))
  const bottom = Math.max(top, Math.min(bounds.height, Math.max(start.y, end.y)))
  return { x: left, y: top, width: right - left, height: bottom - top }
}

export function pageRectangle(rect: Rectangle, scroll: Point): Rectangle {
  // Round both edges so fractional scroll offsets never shift the opposite edge.
  const x = Math.round(rect.x + scroll.x)
  const y = Math.round(rect.y + scroll.y)
  return {
    x,
    y,
    width: Math.round(rect.x + scroll.x + rect.width) - x,
    height: Math.round(rect.y + scroll.y + rect.height) - y,
  }
}

export function nudgeRectangle(rect: Rectangle, delta: Point, bounds: Size, resize: boolean) {
  if (resize) {
    return {
      ...rect,
      width: Math.max(1, Math.min(bounds.width - rect.x, rect.width + delta.x)),
      height: Math.max(1, Math.min(bounds.height - rect.y, rect.height + delta.y)),
    }
  }
  return {
    ...rect,
    x: Math.max(0, Math.min(bounds.width - rect.width, rect.x + delta.x)),
    y: Math.max(0, Math.min(bounds.height - rect.height, rect.y + delta.y)),
  }
}
