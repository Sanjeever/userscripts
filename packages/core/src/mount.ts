export function mountUserscript(
  id: string,
  style: HTMLStyleElement,
  container: HTMLElement = document.body,
): HTMLElement | undefined {
  const hostId = `userscripts-${id}`

  if (document.getElementById(hostId)) {
    return
  }

  const host = document.createElement("div")
  host.id = hostId

  const shadow = host.attachShadow({ mode: "open", delegatesFocus: true })

  const mount = document.createElement("div")
  mount.className = "userscript-root"

  shadow.append(style, mount)
  container.append(host)

  return mount
}
