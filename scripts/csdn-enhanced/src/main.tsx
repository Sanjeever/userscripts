import { GM_addStyle } from "$"
import { Button } from "@userscripts/ui/components/button"
import { useState, type ReactNode } from "react"
import { createRoot } from "react-dom/client"
import { labels } from "./messages"
import { Navigation, readingSections } from "./navigation"
import { prepareReading } from "./reading"
import { applyTheme, ThemeSelect } from "./theme"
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
        <summary aria-label={labels.more}>…</summary>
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

const article = document.querySelector<HTMLElement>(
  "#content_views, .content_box > .article_content > .article",
)
if (article) {
  applyTheme()
  GM_addStyle(pageStyles)
  prepareReading(article)
  mountBefore(article, <ThemeSelect />)
  const sections = readingSections(article)
  const snippets = collectSnippets(article)
  if (sections.length > 1 || snippets.length > 1)
    mountBefore(article, <Navigation sections={sections} snippets={snippets} />)
  const commentTrigger = document.querySelector<HTMLElement>(".go-side-comment")
  if (commentTrigger) {
    const host = mountBefore(
      article,
      <Button
        className="comment-action"
        variant="outline"
        size="sm"
        onClick={() => commentTrigger.click()}
      >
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
