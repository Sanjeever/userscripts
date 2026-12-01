const keywordSelector = "span.new-words-blog[data-tit][data-href], span.words-blog[data-tit]"

function restoreKeyword(word: Element) {
  const text = word.getAttribute("data-tit")
  if (text && word.textContent.trim() === text && !word.closest("a, pre, code")) {
    word.replaceWith(text)
  }
}

export function prepareReading(article: HTMLElement) {
  article.querySelectorAll(keywordSelector).forEach(restoreKeyword)
  new MutationObserver((records) => {
    for (const record of records) {
      for (const node of record.addedNodes) {
        if (!(node instanceof Element)) continue
        if (node.matches(keywordSelector)) restoreKeyword(node)
        else node.querySelectorAll(keywordSelector).forEach(restoreKeyword)
      }
    }
  }).observe(article, { subtree: true, childList: true })

  const title = document.querySelector("#article-header-box h1")
  const first = Array.from(article.childNodes).find((node) =>
    node instanceof HTMLElement
      ? node.checkVisibility() && !!node.textContent.trim()
      : node.nodeType === Node.TEXT_NODE && !!node.textContent?.trim(),
  )
  const normalize = (value: string) => value.trim().replace(/\s+/g, " ")
  if (
    title &&
    first instanceof HTMLElement &&
    first.matches("h1,h2,h3,h4,h5,h6") &&
    normalize(first.textContent) === normalize(title.textContent)
  ) {
    first.dataset.csdnDuplicateTitle = ""
  }
}
