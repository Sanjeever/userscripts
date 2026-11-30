import { isLocale, localeLabels } from "@userscripts/core/i18n"
import { Button } from "@userscripts/ui/components/button"
import { useId, useState } from "react"
import { messages } from "./messages"
import { usePreferences } from "./preferences"

export function SettingsPanel() {
  const panelId = useId()
  const languageId = useId()
  const [open, setOpen] = useState(false)
  const locale = usePreferences((state) => state.locale)
  const setLocale = usePreferences((state) => state.setLocale)
  const copy = messages[locale]

  return (
    <div
      lang={locale}
      className="fixed end-4 bottom-4 z-[2147483647] w-max max-w-[calc(100vw-32px)]"
    >
      <div className="flex flex-col items-end gap-2">
        <Button
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen(!open)}
          className="order-2"
        >
          {copy.settings}
        </Button>
        <div id={panelId} hidden={!open} className="w-72 max-w-full">
          <div className="flex items-center justify-between gap-4 rounded-lg border border-solid border-border bg-background p-4">
            <label htmlFor={languageId} className="text-sm font-medium">
              {copy.language}
            </label>
            <select
              id={languageId}
              value={locale}
              onChange={(event) => {
                const value = event.currentTarget.value

                if (isLocale(value)) {
                  setLocale(value)
                }
              }}
              className="focus-ring h-10 rounded-md border border-solid border-input bg-background px-2 text-sm"
            >
              {Object.entries(localeLabels).map(([value, label]) => (
                <option key={value} lang={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
    </div>
  )
}
