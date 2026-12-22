import { describe, expect, it, vi } from "vitest"
import { blockedEvents, setHandlerBlocking, stopPageHandler } from "./unlock"

describe("copy unlock handlers", () => {
  it("stops site listeners without cancelling the browser action", () => {
    const stopImmediatePropagation = vi.fn()
    const preventDefault = vi.fn()
    const event = { stopImmediatePropagation, preventDefault }
    stopPageHandler(event)
    expect(stopImmediatePropagation).toHaveBeenCalledOnce()
    expect(preventDefault).not.toHaveBeenCalled()
  })

  it("registers and removes capturing listeners for every blocked event", () => {
    const addEventListener = vi.fn()
    const removeEventListener = vi.fn()
    setHandlerBlocking(true, { addEventListener, removeEventListener })
    expect(addEventListener.mock.calls).toEqual(
      blockedEvents.map((type) => [type, stopPageHandler, true]),
    )
    expect(removeEventListener).not.toHaveBeenCalled()

    setHandlerBlocking(false, { addEventListener, removeEventListener })
    expect(removeEventListener.mock.calls).toEqual(
      blockedEvents.map((type) => [type, stopPageHandler, true]),
    )
  })
})
