import { mountUserscript } from "@userscripts/core/mount"
import { Button } from "@userscripts/ui/components/button"
import { useId, useState } from "react"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { useStore } from "zustand"
import { authorPresetKeys, parseAuthorRules } from "./author-filter"
import { copy, locale } from "./messages"
import { preferences, setAuthorRules, setPreference, type PreferenceKey } from "./preferences"
import style from "./settings.css?style"

const groups = [
  { name: copy.timeline, keys: ["followingOnly", "hideReposts", "hideQuotes", "filterAuthors"] },
  {
    name: copy.interface,
    keys: ["hideGrok", "hidePremium", "hideFollowSuggestions", "hideViews", "hideEngagementCounts"],
  },
  { name: copy.appearance, keys: ["wideTimeline", "classicStyle"] },
] satisfies { name: string; keys: PreferenceKey[] }[]

function Preference({ name, controls }: { name: PreferenceKey; controls?: string }) {
  const enabled = useStore(preferences, (state) => state[name])
  return (
    <label className="flex min-h-11 cursor-pointer items-center gap-3 px-1 text-sm">
      <input
        type="checkbox"
        name={name}
        aria-controls={controls}
        className="focus-ring size-4 shrink-0 cursor-pointer accent-primary"
        checked={enabled}
        onChange={(event) => setPreference(name, event.currentTarget.checked)}
      />
      {copy[name]}
    </label>
  )
}

function AuthorFilter() {
  const enabled = useStore(preferences, (state) => state.filterAuthors)
  const saved = useStore(preferences, (state) => state.authorRules)
  const [draft, setDraft] = useState<string | null>(null)
  const [invalid, setInvalid] = useState(false)
  const controls = useId()
  const rulesId = useId()
  const helpId = useId()
  const errorId = useId()
  const value = draft ?? saved

  return (
    <>
      <Preference name="filterAuthors" controls={controls} />
      <div id={controls} hidden={!enabled} className="ms-3 border-s border-border ps-3">
        <fieldset className="min-w-0 border-0">
          <legend className="px-1 pt-1 text-xs font-semibold">{copy.authorPresets}</legend>
          {authorPresetKeys.map((key) => (
            <Preference key={key} name={key} />
          ))}
        </fieldset>
        <form
          aria-labelledby={`${rulesId}-label`}
          className="grid gap-2 px-1 pt-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (parseAuthorRules(value).invalidHandle) {
              setInvalid(true)
              event.currentTarget.querySelector("textarea")?.focus()
              return
            }
            setAuthorRules(value)
            setDraft(null)
          }}
        >
          <label id={`${rulesId}-label`} htmlFor={rulesId} className="text-xs font-semibold">
            {copy.authorRules}
          </label>
          <p id={helpId} className="text-xs text-foreground/75">
            {copy.authorRulesHelp}
          </p>
          <textarea
            id={rulesId}
            name="authorRules"
            className="focus-ring w-full resize-y rounded-md border border-input bg-background px-2 py-1.5 text-base aria-invalid:border-destructive"
            rows={3}
            autoCapitalize="none"
            autoComplete="off"
            autoCorrect="off"
            spellCheck={false}
            aria-describedby={invalid ? `${helpId} ${errorId}` : helpId}
            aria-invalid={invalid || undefined}
            value={value}
            onChange={(event) => {
              const next = event.currentTarget.value
              setDraft(next === saved ? null : next)
              setInvalid(false)
            }}
          />
          {invalid && (
            <p id={errorId} role="alert" className="text-xs text-destructive">
              {copy.invalidAuthorHandle}
            </p>
          )}
          <Button type="submit" size="sm" className="justify-self-start" disabled={value === saved}>
            {copy.saveAuthorRules}
          </Button>
        </form>
      </div>
    </>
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
            {keys.map((key) =>
              key === "filterAuthors" ? (
                <AuthorFilter key={key} />
              ) : (
                <Preference key={key} name={key} />
              ),
            )}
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
