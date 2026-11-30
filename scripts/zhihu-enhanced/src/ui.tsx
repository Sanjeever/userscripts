import { mountUserscript } from "@userscripts/core/mount"
import { Button } from "@userscripts/ui/components/button"
import { useState, type ReactNode } from "react"
import { flushSync } from "react-dom"
import { createRoot, type Root } from "react-dom/client"
import { getProfile, loadProfile } from "./authors"
import { copy, locale } from "./messages"
import { addAuthor, removeAuthor, usePreferences } from "./preferences"
import { Settings } from "./settings"
import uiStyle from "./ui.css?style"

function cloneStyle() {
  return uiStyle.cloneNode(true) as HTMLStyleElement
}

class InlineControl {
  private reactRoot?: Root
  private host?: Element
  private key?: string

  constructor(
    private id: string,
    private prepend = false,
  ) {}

  render(container: HTMLElement | null, key?: string, element?: ReactNode) {
    if (this.host && (this.host.parentElement !== container || !this.host.isConnected)) {
      this.reactRoot?.unmount()
      this.host?.remove()
      this.reactRoot = undefined
      this.host = undefined
      this.key = undefined
    }
    if (!container) return

    if (!this.reactRoot) {
      const mount = mountUserscript(this.id, cloneStyle(), container)
      if (!mount) return
      this.host = (mount.getRootNode() as ShadowRoot).host
      if (this.prepend) container.prepend(this.host)
      this.reactRoot = createRoot(mount)
    }
    if (this.key !== key) {
      this.key = key
      this.reactRoot.render(<div lang={locale}>{element}</div>)
    }
  }
}

function ProfileToggle({ path }: { path: string }) {
  const blocked = usePreferences((state) => state.authors.some((author) => author.path === path))
  const [working, setWorking] = useState(false)
  const [error, setError] = useState(false)

  async function toggle() {
    if (blocked) {
      removeAuthor(path)
      return
    }
    setError(false)
    setWorking(true)
    try {
      const profile = getProfile(document, path) ?? (await loadProfile(path))
      if (profile) {
        addAuthor(profile)
      } else {
        setError(true)
      }
    } finally {
      setWorking(false)
    }
  }

  return (
    <>
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="mt-2"
        onClick={() => void toggle()}
        disabled={working}
      >
        {blocked ? copy.unblockAuthor : copy.blockAuthor}
      </Button>
      {error && (
        <p role="alert" className="mt-2 text-destructive">
          {copy.unavailableProfile}
        </p>
      )}
    </>
  )
}

export function createUi(toggleSearch: () => void) {
  let dialog: HTMLDialogElement | null = null
  const search = new InlineControl("zhihu-enhanced-search", true)
  const profile = new InlineControl("zhihu-enhanced-profile")

  return {
    openSettings() {
      if (!dialog) {
        const mount = mountUserscript("zhihu-enhanced-settings", cloneStyle())
        if (!mount) return

        const reactRoot = createRoot(mount)
        flushSync(() => reactRoot.render(<Settings />))
        dialog = mount.querySelector("dialog")
      }

      if (dialog && !dialog.open) dialog.showModal()
    },
    renderSearch(container: HTMLElement | null, count: number, revealed: boolean) {
      const label = revealed ? copy.hideResults(count) : copy.showResults(count)
      search.render(
        count > 0 ? container : null,
        label,
        <div className="px-4 py-2">
          <Button type="button" variant="outline" size="sm" onClick={toggleSearch}>
            {label}
          </Button>
        </div>,
      )
    },
    renderProfile(container: HTMLElement | null, path?: string) {
      profile.render(
        path ? container : null,
        path,
        path ? <ProfileToggle key={path} path={path} /> : null,
      )
    },
  }
}
