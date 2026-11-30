import { afterEach, describe, expect, it, vi } from "vitest"
import { createPasswordVisibility, resolveRevealMode, revealModes } from "./visibility"

function passwordField() {
  return { type: "password", isConnected: true }
}

afterEach(() => {
  vi.useRealTimers()
})

describe("resolveRevealMode", () => {
  it("preserves supported modes and defaults to hover", () => {
    for (const mode of revealModes) {
      expect(resolveRevealMode(mode)).toBe(mode)
    }

    expect(resolveRevealMode(undefined)).toBe("hover")
    expect(resolveRevealMode("focus")).toBe("hover")
  })
})

describe("password visibility", () => {
  it("reveals after a full hover and conceals on pointer exit", () => {
    vi.useFakeTimers()
    const visibility = createPasswordVisibility()
    const field = passwordField()

    visibility.hover(field)
    vi.advanceTimersByTime(499)
    expect(field.type).toBe("password")

    vi.advanceTimersByTime(1)
    expect(field.type).toBe("text")

    visibility.conceal(field)
    expect(field.type).toBe("password")
  })

  it("restarts the delay when the pointer leaves and re-enters", () => {
    vi.useFakeTimers()
    const visibility = createPasswordVisibility()
    const field = passwordField()

    visibility.hover(field)
    vi.advanceTimersByTime(400)
    visibility.conceal(field)
    visibility.hover(field)

    vi.advanceTimersByTime(100)
    expect(field.type).toBe("password")

    vi.advanceTimersByTime(400)
    expect(field.type).toBe("text")
  })

  it("skips a field that was removed during the hover delay", () => {
    vi.useFakeTimers()
    const visibility = createPasswordVisibility()
    const field = passwordField()

    visibility.hover(field)
    field.isConnected = false
    vi.advanceTimersByTime(500)

    expect(field.type).toBe("password")
  })

  it("cancels a pending hover when the document is concealed", () => {
    vi.useFakeTimers()
    const visibility = createPasswordVisibility()
    const field = passwordField()

    visibility.hover(field)
    visibility.conceal()
    vi.runAllTimers()

    expect(field.type).toBe("password")
  })

  it("toggles one field at a time and ignores unrelated blur events", () => {
    const visibility = createPasswordVisibility()
    const first = passwordField()
    const second = passwordField()

    visibility.toggle(first)
    visibility.conceal(second)
    expect(first.type).toBe("text")

    visibility.toggle(second)
    expect(first.type).toBe("password")
    expect(second.type).toBe("text")

    visibility.toggle(second)
    expect(second.type).toBe("password")
  })

  it("leaves text inputs and site-controlled type changes alone", () => {
    const visibility = createPasswordVisibility()
    const siteField = { type: "text", isConnected: true }
    const revealed = passwordField()

    visibility.toggle(siteField)
    visibility.toggle(revealed)
    revealed.type = "hidden"
    visibility.conceal()

    expect(siteField.type).toBe("text")
    expect(revealed.type).toBe("hidden")
  })
})
