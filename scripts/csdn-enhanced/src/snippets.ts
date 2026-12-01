export interface Snippet {
  pre: HTMLPreElement
  section: string
  anchor: string
  language: string
  preview: string
}

export function codeText(pre: HTMLPreElement) {
  const source = (pre.querySelector(":scope > code") ?? pre).cloneNode(true) as HTMLElement
  for (const extra of source.querySelectorAll(
    ".pre-numbering,.line-numbers-rows,.opt-box,.hljs-ln-numbers,.hide-preCode-box",
  ))
    extra.remove()
  const lines = source.querySelectorAll(".hljs-ln-code, ol.linenums > li")
  if (lines.length) return Array.from(lines, (line) => line.textContent).join("\n")
  for (const br of source.querySelectorAll("br")) br.replaceWith("\n")
  return source.textContent
}

export function collectSnippets(article: HTMLElement) {
  const snippets: Snippet[] = []
  let section = ""
  let anchor = ""
  for (const element of article.querySelectorAll<HTMLElement>("h1,h2,h3,h4,h5,h6,pre")) {
    if (element.closest(".toc")) continue
    if (element instanceof HTMLPreElement) {
      const preview = codeText(element)
        .split("\n")
        .find((line) => line.trim())
        ?.trim()
      if (!preview) continue
      const classes = element.className + " " + (element.querySelector("code")?.className ?? "")
      const language = classes.match(/(?:language-|lang-)([\w+#.-]+)/i)?.[1] ?? ""
      snippets.push({ pre: element, section, anchor, language, preview: preview.slice(0, 90) })
    } else {
      section = element.textContent.trim()
      anchor =
        element.id ||
        element.querySelector("a[id]")?.id ||
        element.querySelector("a[name]")?.getAttribute("name") ||
        ""
    }
  }
  return snippets
}

export function markdown(snippet: Snippet) {
  const text = codeText(snippet.pre)
  const fence = "`".repeat(
    Math.max(3, ...Array.from(text.matchAll(/`+/g), (match) => match[0].length + 1)),
  )
  const url = new URL(location.pathname, location.origin)
  url.hash = snippet.anchor
  const title =
    document
      .querySelector("#article-header-box h1, .article_content > .title")
      ?.textContent.trim() || document.title
  const label = [title, snippet.section]
    .filter(Boolean)
    .join(" · ")
    .replace(/[\\[\]]/g, "\\$&")
  return `${fence}${snippet.language}\n${text}${text.endsWith("\n") ? "" : "\n"}${fence}\n\n[${label}](<${url.href}>)`
}
