import { mountUserscript } from "@userscripts/core/mount"
import { copy, locale } from "./messages"
import outlineStyle from "./reading-outline.css?style"
import { zhihuSelectors } from "./site"

interface Heading {
  element: HTMLHeadingElement
  title: string
}

export interface ReadingOutline {
  body: HTMLElement
  host: Element
  details: HTMLDetailsElement
  headings: Heading[]
}

let outlineSequence = 0

export function removeReadingOutline(outline: ReadingOutline) {
  outline.host.remove()
}

export function syncReadingOutline(
  item: HTMLElement,
  previous?: ReadingOutline,
): ReadingOutline | undefined {
  const content = item.querySelector<HTMLElement>(zhihuSelectors.readingOutline.content)
  const body = content?.querySelector<HTMLElement>(zhihuSelectors.readingOutline.body)
  // Keep the outline within the article header to avoid changing Zhihu's observed content region.
  const header = item.querySelector<HTMLElement>(zhihuSelectors.readingOutline.header)
  const parent = header ?? content?.parentElement
  if (!content || !body || !parent) {
    if (previous) removeReadingOutline(previous)
    return
  }

  const headings = [...body.querySelectorAll<HTMLHeadingElement>("h2, h3")]
    .filter((element) => !element.closest("blockquote, figure, [hidden]"))
    .map((element) => ({ element, title: element.textContent.trim().replace(/\s+/g, " ") }))
    .filter(({ title }) => title !== "")

  if (
    previous?.body === body &&
    previous.host.parentElement === parent &&
    previous.headings.length === headings.length &&
    previous.headings.every(
      ({ element, title }, index) =>
        element === headings[index]?.element && title === headings[index]?.title,
    )
  ) {
    return previous
  }

  const wasOpen = previous?.details.open ?? false
  if (previous) removeReadingOutline(previous)
  if (headings.length < 3) return

  const sequence = ++outlineSequence
  const mount = mountUserscript(
    `zhihu-enhanced-outline-${sequence}`,
    outlineStyle.cloneNode(true) as HTMLStyleElement,
    parent,
  )
  if (!mount) return

  const details = document.createElement("details")
  details.className = "reading-outline"
  details.lang = locale
  details.open = wasOpen
  const summary = document.createElement("summary")
  summary.textContent = copy.contents
  const nav = document.createElement("nav")
  nav.setAttribute("aria-label", copy.contents)
  const list = document.createElement("ul")

  for (const { element, title } of headings) {
    const section = document.createElement("li")
    const jump = document.createElement("button")
    jump.type = "button"
    jump.textContent = title
    jump.addEventListener("click", () => {
      element.scrollIntoView({ block: "start" })
      element.focus({ preventScroll: true })
    })
    if (element.tagName === "H3") section.className = "reading-outline-subheading"
    section.append(jump)
    list.append(section)
  }

  nav.append(list)
  details.append(summary, nav)
  mount.append(details)
  const host = (mount.getRootNode() as ShadowRoot).host
  if (!header) content.before(host)
  return { body, host, details, headings }
}
