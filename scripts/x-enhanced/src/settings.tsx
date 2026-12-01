import { mountUserscript } from "@userscripts/core/mount"
import { Button } from "@userscripts/ui/components/button"
import { useId } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { useStore } from "zustand"
import { copy, locale } from "./messages"
import { preferences, setPreference, type PreferenceKey } from "./preferences"
import style from "./settings.css?style"

const groups = [
  { name: copy.timeline, keys: ["followingOnly", "hideReposts", "hideQuotes"] },
  {
    name: copy.interface,
    keys: ["hideGrok", "hidePremium", "hideFollowSuggestions", "hideViews", "hideEngagementCounts"],
  },
  { name: copy.appearance, keys: ["wideTimeline", "classicStyle"] },
] satisfies { name: string; keys: PreferenceKey[] }[]

function Preference({ name }: { name: PreferenceKey }) {
  const enabled = useStore(preferences, (state) => state[name])
  return (
    <label className="flex min-h-10 cursor-pointer items-center gap-3 px-1 text-sm">
      <input
        type="checkbox"
        className="focus-ring size-4 shrink-0 cursor-pointer accent-primary"
        checked={enabled}
        onChange={(event) => setPreference(name, event.currentTarget.checked)}
      />
      {copy[name]}
    </label>
  )
}

function Settings() {
  const title = useId()
  return (
    <dialog
      lang={locale}
      aria-labelledby={title}
      className="settings-dialog m-auto overflow-auto rounded-lg border border-solid border-border bg-background p-0 text-foreground"
    >
      <div className="flex items-center justify-between gap-3 border-b border-solid border-border px-5 py-3">
        <h1 id={title} className="text-base font-semibold">
          {copy.settings}
        </h1>
        <form method="dialog">
          <Button type="submit" variant="ghost" size="sm" autoFocus>
            {copy.close}
          </Button>
        </form>
      </div>
      <div className="grid gap-3 px-5 py-4">
        {groups.map(({ name, keys }) => (
          <fieldset key={name} className="min-w-0 border-0">
            <legend className="px-1 pt-1 pb-0.5 text-xs font-semibold">{name}</legend>
            {keys.map((key) => (
              <Preference key={key} name={key} />
            ))}
          </fieldset>
        ))}
      </div>
    </dialog>
  )
}

let dialog: HTMLDialogElement | null = null

export function openSettings() {
  if (!dialog) {
    const mount = mountUserscript("x-enhanced-settings", style)
    if (!mount) return
    const root = createRoot(mount)
    flushSync(() => root.render(<Settings />))
    dialog = mount.querySelector("dialog")
  }

  if (dialog && !dialog.open) dialog.showModal()
}
