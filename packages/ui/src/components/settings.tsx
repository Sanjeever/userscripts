import { Button } from "@userscripts/ui/components/button"
import { cn } from "@userscripts/ui/lib/utils"
import { useId, type ComponentProps, type ReactNode } from "react"

export interface SelectOption {
  value: string
  label: string
  lang?: string
}

export function SettingsDialog({
  title,
  closeLabel,
  lang,
  children,
}: {
  title: string
  closeLabel: string
  lang?: string
  children: ReactNode
}) {
  const titleId = useId()

  return (
    <dialog
      lang={lang}
      aria-labelledby={titleId}
      className="settings-dialog m-auto overflow-auto rounded-xl border border-solid border-border bg-background p-0 text-foreground"
    >
      <header className="flex items-center justify-between gap-2 px-5 py-3">
        <h1 id={titleId} className="text-base font-semibold">
          {title}
        </h1>
        <form method="dialog">
          <Button type="submit" variant="ghost" size="sm">
            {closeLabel}
          </Button>
        </form>
      </header>
      <div className="divide-y divide-solid divide-border border-t border-solid border-border px-5">
        {children}
      </div>
    </dialog>
  )
}

export function SettingsSection({ title, children }: { title?: string; children: ReactNode }) {
  const titleId = useId()

  return (
    <section aria-labelledby={title ? titleId : undefined} className="space-y-1 py-3">
      {title && (
        <h2 id={titleId} className="pb-1 text-xs font-semibold">
          {title}
        </h2>
      )}
      {children}
    </section>
  )
}

export function SettingsToggle({
  label,
  checked,
  onChange,
  name,
  controls,
  disabled,
}: {
  label: string
  checked: boolean
  onChange: (checked: boolean) => void
  name?: string
  controls?: string
  disabled?: boolean
}) {
  return (
    <label className="flex min-h-11 cursor-pointer items-center justify-between gap-4 text-sm font-medium">
      {label}
      <input
        type="checkbox"
        name={name}
        aria-controls={controls}
        className="focus-ring size-4 shrink-0 accent-primary"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.currentTarget.checked)}
      />
    </label>
  )
}

export function SettingsSelect({
  label,
  value,
  options,
  onChange,
  autoFocus,
}: {
  label: string
  value: string
  options: SelectOption[]
  onChange: (value: string) => void
  autoFocus?: boolean
}) {
  const selectId = useId()

  return (
    <div className="flex min-h-11 items-center justify-between gap-4 text-sm font-medium">
      <label htmlFor={selectId}>{label}</label>
      <select
        id={selectId}
        autoFocus={autoFocus}
        className="focus-ring h-9 max-w-full rounded-md border border-solid border-input bg-background px-2 text-sm"
        value={value}
        onChange={(event) => onChange(event.currentTarget.value)}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value} lang={option.lang}>
            {option.label}
          </option>
        ))}
      </select>
    </div>
  )
}

export function Input({ className, ...props }: ComponentProps<"input">) {
  return (
    <input
      className={cn(
        "focus-ring h-10 w-full min-w-0 rounded-md border border-solid border-input bg-background px-3 text-sm",
        className,
      )}
      {...props}
    />
  )
}
