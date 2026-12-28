export const sliders =
  "M3 7h4m6 0h8M3 17h10m6 0h2M13 7a3 3 0 1 1-6 0 3 3 0 1 1 6 0M19 17a3 3 0 1 1-6 0 3 3 0 1 1 6 0"
export const nav = ':is(#douyin-navigation, [data-e2e="douyin-navigation"])'
export const outerNav =
  ':is(#douyin-navigation, [data-e2e="douyin-navigation"]:not(#douyin-navigation *))'
export const sidebarPage = "html:not([data-dye-no-sidebar]):not([data-dye-live-fullscreen])"
export const withNav = `${sidebarPage}:has(${nav})`
export const liveNav = `${sidebarPage}[data-dye-live]:is(:not([data-dye-folded]), [data-dye-slide])`
export const commentCard = ":is(#videoSideCard, #relatedVideoCard)"
export const tabItem = ':is([role="tab"], .semi-tabs-tab)'
export function icon(...paths: string[]) {
  const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg")
  svg.setAttribute("viewBox", "0 0 24 24")
  svg.setAttribute("aria-hidden", "true")
  for (const d of paths) {
    const stroke = document.createElementNS(svg.namespaceURI, "path")
    stroke.setAttribute("d", d)
    svg.append(stroke)
  }
  return svg
}
export function element<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
) {
  const el = document.createElement(tag)
  if (className) el.className = className
  if (text) el.textContent = text
  return el
}
export const compact = (text?: string | null) => text?.replace(/\s/g, "") || ""
