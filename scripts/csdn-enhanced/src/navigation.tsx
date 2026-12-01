import { useState } from "react"
import { labels } from "./messages"
import type { Snippet } from "./snippets"

export function readingSections(article: HTMLElement) {
  return Array.from(article.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6"))
    .filter(
      (heading) =>
        !heading.closest(".toc,[data-csdn-duplicate-title]") && heading.textContent.trim(),
    )
    .map((heading, index) => {
      let id =
        heading.id ||
        heading.querySelector("a[id]")?.id ||
        heading.querySelector("a[name]")?.getAttribute("name")
      if (!id) {
        id = `csdn-enhanced-section-${index}`
        heading.id = id
      }
      return { id, title: heading.textContent.trim(), level: Number(heading.tagName.slice(1)) }
    })
}

export function Navigation({
  sections,
  snippets,
}: {
  sections: ReturnType<typeof readingSections>
  snippets: Snippet[]
}) {
  const [expanded, setExpanded] = useState(false)
  const [showCode, setShowCode] = useState(sections.length < 2)
  const minimumLevel = Math.min(...sections.map((section) => section.level))
  return (
    <nav className="outline" aria-label={labels.contents}>
      <button
        type="button"
        className="outline-toggle"
        aria-expanded={expanded}
        aria-controls="outline-body"
        onClick={() => setExpanded(!expanded)}
      >
        {labels.contents} {expanded ? "▴" : "▾"}
      </button>
      <div id="outline-body" className={expanded ? "expanded" : ""}>
        <div className="outline-switch">
          {sections.length > 1 && (
            <button type="button" aria-pressed={!showCode} onClick={() => setShowCode(false)}>
              {labels.contents}
            </button>
          )}
          {snippets.length > 1 && (
            <button type="button" aria-pressed={showCode} onClick={() => setShowCode(true)}>
              {labels.code} ({snippets.length})
            </button>
          )}
        </div>
        <div className="outline-list">
          {showCode
            ? snippets.map((snippet, index) => (
                <div key={index}>
                  {snippet.section && snippet.section !== snippets[index - 1]?.section && (
                    <strong>{snippet.section}</strong>
                  )}
                  <button
                    type="button"
                    title={snippet.preview}
                    onClick={() => {
                      setExpanded(false)
                      snippet.pre.tabIndex = -1
                      snippet.pre.focus({ preventScroll: true })
                      snippet.pre.scrollIntoView({ block: "center" })
                    }}
                  >
                    {snippet.language && <small>{snippet.language} · </small>}
                    {snippet.preview}
                  </button>
                </div>
              ))
            : sections.map((section) => (
                <a
                  key={section.id}
                  href={`#${encodeURIComponent(section.id)}`}
                  style={{ paddingInlineStart: 8 + Math.min(section.level - minimumLevel, 3) * 8 }}
                  onClick={() => setExpanded(false)}
                >
                  {section.title}
                </a>
              ))}
        </div>
      </div>
    </nav>
  )
}
