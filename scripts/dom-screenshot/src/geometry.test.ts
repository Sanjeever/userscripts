import { describe, expect, it } from "vitest"
import { boundedRectangle, nudgeRectangle, pageRectangle } from "./geometry"

const bounds = { width: 300, height: 200 }

describe("screenshot geometry", () => {
  it("normalizes a reverse drag and clips it to the viewport", () => {
    expect(boundedRectangle({ x: 320, y: 120 }, { x: 25, y: -10 }, bounds)).toEqual({
      x: 25,
      y: 0,
      width: 275,
      height: 120,
    })
  })

  it("adds scroll offsets in CSS pixels and rounds the edges independently", () => {
    expect(
      pageRectangle({ x: 20.2, y: 40.2, width: 100, height: 75 }, { x: 10.6, y: 500.6 }),
    ).toEqual({
      x: 31,
      y: 541,
      width: 100,
      height: 75,
    })
  })

  it("keeps keyboard moves and resizing inside the viewport", () => {
    const selection = { x: 230, y: 100, width: 60, height: 50 }
    expect(nudgeRectangle(selection, { x: 20, y: -200 }, bounds, false)).toEqual({
      x: 240,
      y: 0,
      width: 60,
      height: 50,
    })
    expect(nudgeRectangle(selection, { x: 40, y: -80 }, bounds, true)).toEqual({
      ...selection,
      width: 70,
      height: 1,
    })
  })
})
