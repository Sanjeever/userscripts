export const revealModes = ["hover", "double-click", "click", "ctrl-click"] as const
export type RevealMode = (typeof revealModes)[number]

export function resolveRevealMode(value: unknown): RevealMode {
  return revealModes.find((mode) => mode === value) ?? "hover"
}

type PasswordField = Pick<HTMLInputElement, "isConnected" | "type">
const hoverDelay = 500

export function createPasswordVisibility() {
  let pending: { field: PasswordField; timer: ReturnType<typeof setTimeout> } | undefined
  let revealed: PasswordField | undefined

  function conceal(field?: PasswordField) {
    if (pending && (!field || field === pending.field)) {
      clearTimeout(pending.timer)
      pending = undefined
    }

    if (revealed && (!field || field === revealed)) {
      const input = revealed
      revealed = undefined

      if (input.type === "text") {
        input.type = "password"
      }
    }
  }

  function reveal(field: PasswordField) {
    if (field.type === "password" && field.isConnected) {
      conceal()
      field.type = "text"
      revealed = field
    }
  }

  function hover(field: PasswordField) {
    if (field.type !== "password" || field === pending?.field) {
      return
    }

    conceal()
    pending = {
      field,
      timer: setTimeout(() => {
        pending = undefined
        reveal(field)
      }, hoverDelay),
    }
  }

  function toggle(field: PasswordField) {
    if (field === revealed && field.type === "text") {
      conceal(field)
    } else {
      reveal(field)
    }
  }

  return { conceal, hover, toggle }
}
