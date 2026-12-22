import { describe, expect, it } from "vitest"
import { emptyEdit, hasEdits, mapSelection, undoEdit, visibleSize } from "./edit"

describe("screenshot editing", () => {
  it("maps a drag selection from normalized coordinates into the current crop", () => {
    const bounds = { width: 1000, height: 500 }
    expect(mapSelection({ x: 0.75, y: 0.25 }, { x: 0.25, y: 0.75 }, null, bounds)).toEqual({
      x: 250,
      y: 125,
      width: 500,
      height: 250,
    })
    expect(
      mapSelection(
        { x: 0, y: 0 },
        { x: 1, y: 1 },
        { x: 100, y: 50, width: 400, height: 200 },
        bounds,
      ),
    ).toEqual({ x: 100, y: 50, width: 400, height: 200 })
    expect(mapSelection({ x: -1, y: 1.5 }, { x: 0.5, y: 0.5 }, null, bounds)).toEqual({
      x: 0,
      y: 250,
      width: 500,
      height: 250,
    })
  })

  it("undoes the latest shape before removing the crop", () => {
    let edit = emptyEdit()
    expect(hasEdits(edit)).toBe(false)
    expect(undoEdit(edit)).toBe(edit)

    edit = {
      crop: { x: 10, y: 20, width: 300, height: 200 },
      shapes: [{ kind: "rect", rect: { x: 30, y: 40, width: 50, height: 60 } }],
    }
    expect(hasEdits(edit)).toBe(true)
    expect(undoEdit(edit)).toEqual({ ...edit, shapes: [] })
    expect(undoEdit({ ...edit, shapes: [] })).toEqual({ crop: null, shapes: [] })
    expect(visibleSize({ width: 1000, height: 500 }, edit.crop)).toEqual({
      width: 300,
      height: 200,
    })
    expect(visibleSize({ width: 1000, height: 500 }, null)).toEqual({
      width: 1000,
      height: 500,
    })
  })
})
