import { Button } from "@userscripts/ui/components/button"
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

const fieldClass =
  "focus-ring h-10 w-full min-w-0 rounded-md border border-solid border-input bg-background px-3 text-sm"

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
  const titleId = useId()
  const keywordTitleId = useId()
  const authorTitleId = useId()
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
    <dialog
      lang={locale}
      aria-labelledby={titleId}
      className="settings-dialog m-auto overflow-auto rounded-xl border border-solid border-border p-0"
    >
      <div className="divide-y divide-solid divide-border">
        <header className="flex items-center justify-between gap-2 px-5 py-4">
          <h1 id={titleId} className="text-base font-semibold">
            {copy.settings}
          </h1>
          <form method="dialog">
            <Button type="submit" variant="ghost" size="sm">
              {copy.close}
            </Button>
          </form>
        </header>
        <label className="flex items-center justify-between gap-4 px-5 py-3 font-medium">
          {copy.appearance}
          <select
            ref={(node) => {
              if (node) node.autofocus = true
            }}
            className="focus-ring h-9 max-w-full rounded-md border border-solid border-input bg-background px-2 text-sm"
            value={appearance}
            onChange={(event) => setAppearance(resolveAppearanceMode(event.currentTarget.value))}
          >
            {appearanceModes.map((mode) => (
              <option key={mode} value={mode}>
                {copy.appearanceOptions[mode]}
              </option>
            ))}
          </select>
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 font-medium">
          {copy.wideLayout}
          <input
            className="focus-ring size-4 accent-primary"
            type="checkbox"
            checked={wideLayout}
            onChange={(event) => setWideLayout(event.currentTarget.checked)}
          />
        </label>
        <label className="flex cursor-pointer items-center justify-between gap-4 px-5 py-4 font-medium">
          {copy.collapseOnBlankClick}
          <input
            className="focus-ring size-4 accent-primary"
            type="checkbox"
            checked={collapseOnBlankClick}
            onChange={(event) => setCollapseOnBlankClick(event.currentTarget.checked)}
          />
        </label>
        <section aria-labelledby={keywordTitleId} className="space-y-3 px-5 py-4">
          <h2 id={keywordTitleId} className="font-medium">
            {copy.keywords}
          </h2>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              addKeyword(keyword)
              setKeyword("")
            }}
          >
            <input
              className={fieldClass}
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
            <ul className="divide-y divide-solid divide-border">
              {keywords.map((item) => (
                <li key={item} className="flex items-center justify-between gap-3 py-1">
                  <span className="min-w-0 wrap-anywhere">{item}</span>
                  <RemoveButton name={item} onClick={() => removeKeyword(item)} />
                </li>
              ))}
            </ul>
          )}
        </section>
        <section aria-labelledby={authorTitleId} className="space-y-3 px-5 py-4">
          <h2 id={authorTitleId} className="font-medium">
            {copy.authors}
          </h2>
          <form
            className="flex gap-2"
            onSubmit={(event) => {
              event.preventDefault()
              if (!adding) void submitAuthor()
            }}
          >
            <input
              className={fieldClass}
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
            <ul className="divide-y divide-solid divide-border">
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
        </section>
      </div>
    </dialog>
  )
}
