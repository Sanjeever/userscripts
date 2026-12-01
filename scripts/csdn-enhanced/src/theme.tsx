import { storageKey } from "@userscripts/core/storage"
import { GM_addValueChangeListener, GM_getValue, GM_setValue } from "$"
import { create } from "zustand"
import { labels } from "./messages"

const themeKey = storageKey("csdn-enhanced", "theme")
const modes = ["system", "light", "dark"] as const
function mode(value: unknown) {
  return value === "light" || value === "dark" ? value : "system"
}
const useTheme = create(() => ({ mode: mode(GM_getValue(themeKey)) }))

export function applyTheme() {
  const system = matchMedia("(prefers-color-scheme: dark)")
  function update() {
    const choice = useTheme.getState().mode
    document.documentElement.dataset.csdnTheme =
      choice === "system" ? (system.matches ? "dark" : "light") : choice
  }
  update()
  system.addEventListener("change", update)
  useTheme.subscribe(update)
  GM_addValueChangeListener(themeKey, (_key, _old, value, remote) => {
    if (remote) useTheme.setState({ mode: mode(value) })
  })
}

export function ThemeSelect() {
  const choice = useTheme((state) => state.mode)
  return (
    <label className="theme-choice">
      {labels.theme}
      <select
        value={choice}
        onChange={(event) => {
          const next = mode(event.currentTarget.value)
          GM_setValue(themeKey, next)
          useTheme.setState({ mode: next })
        }}
      >
        {modes.map((value) => (
          <option key={value} value={value}>
            {labels[value]}
          </option>
        ))}
      </select>
    </label>
  )
}
