import { GM_addStyle } from "$"
import { Button } from "@userscripts/ui/components/button"
import { useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { labels } from "./messages"
import { codeText, collectSnippets, markdown, type Snippet } from "./snippets"
import pageStyles from "./page.css?inline"
import styles from "./ui.css?inline"

const sheet = new CSSStyleSheet()
sheet.replaceSync(styles)

function mountBefore(target: Element, content: ReactNode) {
  const host = document.createElement("div")
  target.before(host)
  const shadow = host.attachShadow({ mode: "open" })
  shadow.adoptedStyleSheets = [sheet]
  const container = document.createElement("div")
  container.className = "userscript-root"
  shadow.append(container)
  createRoot(container).render(content)
  return host
}

function CodeIndex({ snippets }: { snippets: Snippet[] }) {
  return (
    <details className="code-index">
      <summary>
        {labels.code} ({snippets.length})
      </summary>
      <nav aria-label={labels.code}>
        {snippets.map((snippet, index) => (
          <div key={index}>
            {snippet.section && snippet.section !== snippets[index - 1]?.section && (
              <strong>{snippet.section}</strong>
            )}
            <button
              type="button"
              onClick={() => {
                snippet.pre.tabIndex = -1
                snippet.pre.focus({ preventScroll: true })
                snippet.pre.scrollIntoView({ block: "center" })
              }}
            >
              {snippet.language && <small>{snippet.language} · </small>}
              {snippet.preview}
            </button>
          </div>
        ))}
      </nav>
    </details>
  )
}

function Actions({ snippet }: { snippet: Snippet }) {
  const [status, setStatus] = useState("")
  async function copy(withSource: boolean) {
    try {
      await navigator.clipboard.writeText(withSource ? markdown(snippet) : codeText(snippet.pre))
      setStatus(labels.ok)
    } catch {
      setStatus(labels.error)
    }
  }
  return (
    <div className="actions">
      <span role="status">{status}</span>
      <Button type="button" size="sm" variant="ghost" onClick={() => void copy(false)}>
        {labels.copy}
      </Button>
      <details>
        <summary aria-label={labels.more}>···</summary>
        <Button
          type="button"
          size="sm"
          variant="outline"
          onClick={(event) => {
            const details = event.currentTarget.closest("details")!
            void copy(true)
            details.open = false
            details.querySelector("summary")?.focus()
          }}
        >
          {labels.markdown}
        </Button>
      </details>
    </div>
  )
}

const article = document.querySelector<HTMLElement>("#content_views")
if (article) {
  GM_addStyle(pageStyles)
  const snippets = collectSnippets(article)
  if (snippets.length > 1) {
    const host = mountBefore(article, <CodeIndex snippets={snippets} />)
    const directory = document.querySelector<HTMLElement>(".toc-box")
    if (directory) {
      const place = () => {
        const target =
          directory.getBoundingClientRect().width && window.innerWidth >= 1000 ? directory : article
        if (host.nextElementSibling !== target) target.before(host)
      }
      place()
      new ResizeObserver(place).observe(directory)
      matchMedia("(min-width: 1000px)").addEventListener("change", place)
    }
  }
  for (const snippet of snippets) {
    snippet.pre.querySelector('code[onclick*="mdcp.signin"]')?.removeAttribute("onclick")
    snippet.pre.dataset.csdnEnhanced = ""
    mountBefore(snippet.pre, <Actions snippet={snippet} />)
  }
}
