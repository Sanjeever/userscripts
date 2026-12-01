import { GM_addStyle } from "$"
import { Button } from "@userscripts/ui/components/button"
import { useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { labels } from "./messages"
import { prepareReading } from "./reading"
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
  prepareReading(article)
  const snippets = collectSnippets(article)
  const headings = Array.from(article.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6")).filter(
    (heading) => !heading.closest(".toc,[data-csdn-duplicate-title]") && heading.textContent.trim(),
  )
  if (headings.length > 1) {
    mountBefore(
      article,
      <details className="code-index">
        <summary>{labels.contents}</summary>
        <nav aria-label={labels.contents}>
          {headings.map((heading, index) => {
            const anchor =
              heading.id ||
              heading.querySelector("a[id]")?.id ||
              heading.querySelector("a[name]")?.getAttribute("name")
            if (!anchor) heading.id = `csdn-enhanced-section-${index}`
            return (
              <a key={index} href={`#${encodeURIComponent(anchor || heading.id)}`}>
                {heading.textContent.trim()}
              </a>
            )
          })}
        </nav>
      </details>,
    )
  }
  if (snippets.length > 1) mountBefore(article, <CodeIndex snippets={snippets} />)
  const commentTrigger = document.querySelector<HTMLElement>(".go-side-comment")
  if (commentTrigger) {
    const host = mountBefore(
      article,
      <Button variant="outline" size="sm" onClick={() => commentTrigger.click()}>
        {labels.comments}
      </Button>,
    )
    article.after(host)
  }
  for (const snippet of snippets) {
    snippet.pre.querySelector('code[onclick*="mdcp.signin"]')?.removeAttribute("onclick")
    snippet.pre.dataset.csdnEnhanced = ""
    mountBefore(snippet.pre, <Actions snippet={snippet} />)
  }
}
