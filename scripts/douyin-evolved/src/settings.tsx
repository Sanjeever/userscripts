import { localeLabels, resolveLocale } from "@userscripts/core/i18n"
import { mountUserscript } from "@userscripts/core/mount"
import { Button } from "@userscripts/ui/components/button"
import {
  SettingsDialog,
  SettingsSection,
  SettingsSelect,
  SettingsToggle,
} from "@userscripts/ui/components/settings"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { useStore } from "zustand"
import { element, icon, sliders } from "./dom"
import { messages, t } from "./messages"
import {
  entryGroups,
  holdRates,
  liveEntries,
  preferences,
  setPreference,
  setVisibility,
  type Toggle,
} from "./preferences"
import style from "./settings.css?style"

const locales = Object.entries(localeLabels).map(([value, label]) => ({
  value,
  label,
  lang: value,
}))
const groups = Object.keys(entryGroups) as (keyof typeof entryGroups)[]

function Settings({ live }: { live: boolean }) {
  const state = useStore(preferences)
  const { locale, hiddenEntries, liveHidden, holdSpeed } = state
  const copy = messages[locale]
  function toggle(name: Exclude<Toggle, "collapsed">) {
    return (
      <SettingsToggle
        key={name}
        name={name}
        label={copy[name]}
        checked={state[name]}
        onChange={(checked) => setPreference(name, checked)}
      />
    )
  }

  return (
    <SettingsDialog
      title={live ? copy.liveSettings : copy.settings}
      closeLabel={copy.close}
      lang={locale}
    >
      <SettingsSection>
        <SettingsSelect
          label={copy.language}
          value={locale}
          options={locales}
          onChange={(value) => setPreference("locale", resolveLocale(value))}
        />
      </SettingsSection>
      {live ? (
        <SettingsSection>
          <p className="text-xs text-foreground/75">{copy.liveHint}</p>
          {liveEntries.map((name) => (
            <SettingsToggle
              key={name}
              name={name}
              label={copy[name]}
              checked={!liveHidden.has(name)}
              onChange={(checked) => setVisibility("liveHidden", [name], checked)}
            />
          ))}
        </SettingsSection>
      ) : (
        <>
          <SettingsSection title={copy.playback}>
            {toggle("highestQuality")}
            {toggle("skipAds")}
            <SettingsSelect
              label={copy.holdSpeed}
              value={String(holdSpeed)}
              options={holdRates.map((rate) => ({
                value: String(rate),
                label: rate ? rate + "×" : copy.off,
              }))}
              onChange={(value) => setPreference("holdSpeed", Number(value))}
            />
            <p className="text-xs text-foreground/75">{copy.playbackHint}</p>
          </SettingsSection>
          <SettingsSection title={copy.layout}>
            {toggle("styled")}
            {toggle("hideFiling")}
            {toggle("hideRightRail")}
            {toggle("quickBlock")}
            <p className="text-xs text-foreground/75">{copy.blockHint}</p>
          </SettingsSection>
          <SettingsSection>
            <p className="text-xs text-foreground/75">{copy.entriesHint}</p>
            {groups.map((group) => {
              const keys = entryGroups[group]
              const show = keys.every((key) => hiddenEntries.has(key))
              return (
                <fieldset key={group} className="min-w-0 border-0">
                  <legend className="sr-only">{copy[group]}</legend>
                  <div className="flex items-center justify-between gap-2">
                    <h2 className="text-xs font-semibold">{copy[group]}</h2>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setVisibility("hiddenEntries", keys, show)}
                    >
                      {show ? copy.showAll : copy.hideAll}
                    </Button>
                  </div>
                  <div className="grid grid-cols-2 gap-x-5">
                    {keys.map((name) => (
                      <SettingsToggle
                        key={name}
                        name={name}
                        label={copy[name]}
                        checked={!hiddenEntries.has(name)}
                        onChange={(checked) => setVisibility("hiddenEntries", [name], checked)}
                      />
                    ))}
                  </div>
                </fieldset>
              )
            })}
          </SettingsSection>
        </>
      )}
    </SettingsDialog>
  )
}

// The triggers belong to Douyin's navigation. Only mount the dialog when it is first opened.
export function createSettings(live: boolean) {
  const id = live ? "dye-live-settings" : "dye-settings"
  const trigger = element("button")
  trigger.type = "button"
  trigger.id = id + "-button"
  trigger.setAttribute("aria-haspopup", "dialog")
  trigger.setAttribute("aria-expanded", "false")
  trigger.append(icon(sliders))
  const label = element("span")
  if (!live) trigger.append(label)
  function translate() {
    trigger.lang = preferences.getState().locale
    trigger.title = live ? t().liveSettings : t().settings
    trigger.setAttribute("aria-label", trigger.title)
    label.textContent = trigger.title
  }
  translate()
  preferences.subscribe((state, previous) => {
    if (state.locale !== previous.locale) translate()
  })

  let dialog: HTMLDialogElement | null = null
  function open() {
    if (!dialog) {
      const mount = mountUserscript(id, style.cloneNode(true) as HTMLStyleElement)
      if (!mount) return
      const root = createRoot(mount)
      flushSync(() => root.render(<Settings live={live} />))
      dialog = mount.querySelector("dialog")
      if (!dialog) return
      dialog.addEventListener("keydown", (event) => event.stopPropagation())
      dialog.addEventListener("close", () => trigger.setAttribute("aria-expanded", "false"))
      dialog.addEventListener("click", (event) => {
        if (!dialog || event.target !== dialog) return
        const { left, right, top, bottom } = dialog.getBoundingClientRect()
        if (
          event.clientX < left ||
          event.clientX > right ||
          event.clientY < top ||
          event.clientY > bottom
        )
          dialog.close()
      })
    }
    if (!dialog.open) {
      dialog.showModal()
      trigger.setAttribute("aria-expanded", "true")
    }
  }
  trigger.onclick = (event) => {
    event.stopPropagation()
    if (event.detail > 0) trigger.blur()
    open()
  }
  return { trigger, open, close: () => dialog?.close() }
}
