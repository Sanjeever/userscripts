import { Button } from "@userscripts/ui/components/button"
import {
  Input,
  SettingsDialog,
  SettingsSection,
  SettingsSelect,
  SettingsToggle,
} from "@userscripts/ui/components/settings"
import { useId, useState } from "react"
import { loadProfile } from "./authors"
import { copy, locale } from "./messages"
import {
  addAuthor,
  addKeyword,
  appearanceModes,
  removeAuthor,
  removeKeyword,
  resolveAppearanceMode,
  setAppearance,
  setCollapseOnBlankClick,
  setWideLayout,
  usePreferences,
} from "./preferences"
import { getProfilePath } from "./urls"

function RemoveButton({ name, onClick }: { name: string; onClick: () => void }) {
  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      aria-label={copy.removeItem(name)}
      onClick={onClick}
    >
      {copy.remove}
    </Button>
  )
}

export function Settings() {
  const authorErrorId = useId()
  const { appearance, wideLayout, collapseOnBlankClick, keywords, authors } = usePreferences()
  const [keyword, setKeyword] = useState("")
  const [profile, setProfile] = useState("")
  const [error, setError] = useState("")
  const [adding, setAdding] = useState(false)

  async function submitAuthor() {
    const path = getProfilePath(profile.trim())
    if (!path) {
      setError(copy.invalidProfile)
      return
    }
    if (authors.some((author) => author.path === path && author.id)) {
      setProfile("")
      setError("")
      return
    }

    setError("")
    setAdding(true)
    try {
      const author = await loadProfile(path)
      if (!author) {
        setError(copy.unavailableProfile)
        return
      }
      addAuthor(author)
      setProfile("")
    } finally {
      setAdding(false)
    }
  }

  return (
    <SettingsDialog title={copy.settings} closeLabel={copy.close} lang={locale}>
      <SettingsSection>
        <SettingsSelect
          label={copy.appearance}
          autoFocus
          value={appearance}
          options={appearanceModes.map((mode) => ({
            value: mode,
            label: copy.appearanceOptions[mode],
          }))}
          onChange={(value) => setAppearance(resolveAppearanceMode(value))}
        />
        <SettingsToggle label={copy.wideLayout} checked={wideLayout} onChange={setWideLayout} />
        <SettingsToggle
          label={copy.collapseOnBlankClick}
          checked={collapseOnBlankClick}
          onChange={setCollapseOnBlankClick}
        />
      </SettingsSection>
      <SettingsSection title={copy.keywords}>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            addKeyword(keyword)
            setKeyword("")
          }}
        >
          <Input
            aria-label={copy.keywordInput}
            placeholder={copy.keywordInput}
            value={keyword}
            onChange={(event) => setKeyword(event.currentTarget.value)}
          />
          <Button type="submit" variant="outline" disabled={!keyword.trim()}>
            {copy.add}
          </Button>
        </form>
        {keywords.length > 0 && (
          <ul className="divide-y divide-solid divide-border pt-1">
            {keywords.map((item) => (
              <li key={item} className="flex items-center justify-between gap-3 py-1">
                <span className="min-w-0 wrap-anywhere">{item}</span>
                <RemoveButton name={item} onClick={() => removeKeyword(item)} />
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>
      <SettingsSection title={copy.authors}>
        <form
          className="flex gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            if (!adding) void submitAuthor()
          }}
        >
          <Input
            aria-label={copy.authorInput}
            aria-invalid={Boolean(error)}
            aria-describedby={error ? authorErrorId : undefined}
            autoCapitalize="none"
            spellCheck={false}
            placeholder={copy.authorInput}
            value={profile}
            disabled={adding}
            onChange={(event) => {
              setProfile(event.currentTarget.value)
              setError("")
            }}
          />
          <Button type="submit" variant="outline" disabled={adding || !profile.trim()}>
            {adding ? copy.adding : copy.add}
          </Button>
        </form>
        {error && (
          <p id={authorErrorId} role="alert" className="text-destructive">
            {error}
          </p>
        )}
        {authors.length > 0 && (
          <ul className="divide-y divide-solid divide-border pt-1">
            {authors.map(({ path, name }) => (
              <li key={path} className="flex min-w-0 items-center justify-between gap-3 py-1">
                <Button
                  asChild
                  variant="ghost"
                  size="sm"
                  className="h-auto min-w-0 shrink justify-start px-1 py-1 text-start whitespace-normal"
                >
                  <a href={`https://www.zhihu.com${path}`} className="wrap-anywhere">
                    {name}
                  </a>
                </Button>
                <RemoveButton name={name} onClick={() => removeAuthor(path)} />
              </li>
            ))}
          </ul>
        )}
      </SettingsSection>
    </SettingsDialog>
  )
}
