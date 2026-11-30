export function mountUserscript(id: string, style: HTMLStyleElement): HTMLElement | undefined {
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
  document.body.append(host)

  return mount
}
