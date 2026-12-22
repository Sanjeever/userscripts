import { isLocale, localeLabels } from "@userscripts/core/i18n"
import { Button } from "@userscripts/ui/components/button"
import { SettingsSelect } from "@userscripts/ui/components/settings"
import { useId, useState } from "react"
import { messages } from "./messages"
import { usePreferences } from "./preferences"

export function SettingsPanel() {
  const panelId = useId()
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
          <div className="rounded-lg border border-solid border-border bg-background p-4">
            <SettingsSelect
              label={copy.language}
              value={locale}
              options={Object.entries(localeLabels).map(([value, label]) => ({
                value,
                label,
                lang: value,
              }))}
              onChange={(value) => {
                if (isLocale(value)) setLocale(value)
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}
