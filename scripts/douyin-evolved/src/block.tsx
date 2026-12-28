import { mountUserscript } from "@userscripts/core/mount"
import { Button } from "@userscripts/ui/components/button"
import { flushSync } from "react-dom"
import { createRoot } from "react-dom/client"
import { useStore } from "zustand"
import {
  type Author,
  authorCards,
  authorFollow,
  authorPanel,
  currentAuthor,
  currentClip,
  profileLink,
  sameAuthor,
} from "./block-author"
import { blockMessages } from "./block-messages"
import { blockAuthor, createUserService } from "./block-service"
import { element, icon } from "./dom"
import { preferences } from "./preferences"
import style from "./settings.css?style"
import { clickControl, findNext } from "./video"

export {
  authorCards,
  authorFollow,
  authorPanel,
  authorTab,
  feedNickname,
  videoAvatar,
} from "./block-author"

type BlockTarget = Author & { url: string; clip: ReturnType<typeof currentClip> }

function Confirmation({ name, onConfirm }: { name: string; onConfirm: () => void }) {
  const locale = useStore(preferences, (state) => state.locale)
  const copy = blockMessages[locale]
  return (
    <dialog
      lang={locale}
      aria-labelledby="author"
      aria-describedby="effect"
      className="settings-dialog m-auto overflow-auto rounded-xl border border-solid border-border bg-background p-5 text-foreground"
      onKeyDown={(event) => event.stopPropagation()}
    >
      <h2 id="author" className="text-base font-semibold wrap-anywhere">
        {copy.heading(name)}
      </h2>
      <p id="effect" className="mt-2 mb-5 text-sm">
        {copy.explanation}
      </p>
      <form method="dialog" className="flex flex-wrap justify-end gap-2">
        <Button type="submit" variant="outline">
          {copy.cancel}
        </Button>
        <Button
          type="button"
          variant="outline"
          className="text-destructive"
          onClick={(event) => {
            if (event.isTrusted) onConfirm()
          }}
        >
          {copy.confirm}
        </Button>
      </form>
    </dialog>
  )
}

function createPrompt() {
  const mount = mountUserscript("douyin-evolved-block", style.cloneNode(true) as HTMLStyleElement)
  if (!mount) return
  const container = element("div")
  mount.append(container)
  const root = createRoot(container)
  return {
    open(name: string, onConfirm: () => void) {
      flushSync(() => root.render(<Confirmation name={name} onConfirm={onConfirm} />))
      const dialog = container.querySelector("dialog")
      dialog?.showModal()
      return dialog
    },
    notice(message: string) {
      const notice = element(
        "div",
        "pointer-events-none fixed top-16 left-1/2 z-[2147483647] max-w-[90vw] -translate-x-1/2 rounded-lg bg-primary px-4 py-3 text-sm wrap-anywhere text-primary-foreground shadow-lg",
        message,
      )
      notice.lang = preferences.getState().locale
      notice.setAttribute("role", "status")
      mount.append(notice)
      setTimeout(() => notice.remove(), 4500)
    },
  }
}

function advanceAfterBlock(author: BlockTarget) {
  if (
    !author.clip ||
    !preferences.getState().quickBlock ||
    document.hidden ||
    document.documentElement.hasAttribute("data-dye-live") ||
    !sameAuthor(currentAuthor(), author)
  )
    return
  // Avoid advancing twice if the user switched clips while the request was in flight.
  const clip = currentClip(author.follow)
  if (
    !clip ||
    clip.card !== author.clip.card ||
    clip.key !== author.clip.key ||
    clip.url !== author.clip.url
  )
    return
  const next = findNext(clip.card)
  if (next) clickControl(next)
}

export function createBlockControls(page: Window & typeof globalThis, schedule: () => void) {
  const button = element("button")
  button.id = "dye-quick-block"
  button.type = "button"
  button.setAttribute("aria-haspopup", "dialog")
  const label = element("span")
  button.append(icon("M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0ZM5.6 5.6l12.8 12.8"), label)
  let target: Author | undefined
  let confirming: BlockTarget | undefined
  let pending: BlockTarget | undefined
  let followedProfile: Author | undefined
  let blockedUrl: string | undefined
  let service: ReturnType<typeof createUserService> | undefined
  let prompt: ReturnType<typeof createPrompt>
  let dialog: HTMLDialogElement | null | undefined

  function canBlock(current: Author | undefined, author: Author): current is Author {
    return (
      preferences.getState().quickBlock &&
      sameAuthor(current, author) &&
      !current.following &&
      !followedProfile &&
      !pending
    )
  }

  function matchFollowStyle(follow: Element) {
    const { width, height } = follow.getBoundingClientRect()
    const computed = getComputedStyle(follow)
    Object.assign(button.style, {
      width: width >= 64 && width <= 128 ? width + "px" : "",
      minWidth: "max-content",
      height: height >= 24 && height <= 44 ? height + "px" : "",
      borderRadius: computed.borderRadius,
      font: computed.font || "",
    })
  }

  const layout = new MutationObserver(schedule)
  const resize = new ResizeObserver(([entry]) => {
    if (entry && entry.target === target?.follow) matchFollowStyle(entry.target)
  })

  function update() {
    const { quickBlock, locale } = preferences.getState()
    layout.disconnect()
    if (quickBlock) {
      // Observe panel visibility without monitoring the player's progress bar.
      for (const el of document.querySelectorAll(
        [authorCards, authorPanel, authorFollow].join(", "),
      )) {
        layout.observe(el, { attributeFilter: ["style"] })
      }
      for (const copy of document.querySelectorAll("#dye-quick-block")) {
        if (copy !== button) copy.remove()
      }
    }
    const previousFollow = target?.follow
    target = quickBlock ? currentAuthor() : undefined
    if (previousFollow !== target?.follow) {
      resize.disconnect()
      if (target) {
        matchFollowStyle(target.follow)
        resize.observe(target.follow)
      }
    }
    // The profile can report a follow before Douyin updates its button.
    if (followedProfile && (target?.following || !sameAuthor(target, followedProfile)))
      followedProfile = undefined
    if (confirming && !canBlock(target, confirming)) {
      confirming = undefined
      dialog?.close()
    }
    if (!target) return button.remove()
    const { name, follow, url } = target
    const done = !!url && blockedUrl === url
    const busy = !!pending && pending.url === url
    const following = target.following || !!followedProfile
    const copy = blockMessages[locale]
    const text = done ? copy.blocked : busy ? copy.busy : copy.block
    const disabled = done || following || !!pending
    if (button.disabled !== disabled) button.disabled = disabled
    const title = following && !done && !busy ? copy.disabled(name) : `${text} @${name}`
    if (button.title !== title) {
      label.textContent = text
      button.lang = locale
      button.setAttribute("aria-busy", String(busy))
      button.title = title
      button.setAttribute("aria-label", title)
    }
    // Put the action outside a fixed-width wrapper that would clip it.
    const group = follow.parentElement
    if (!group) return button.remove()
    const computed = getComputedStyle(group)
    const clipped =
      /hidden|clip/.test(computed.overflowX || computed.overflow) &&
      !group.querySelector(profileLink)
    const anchor = clipped || group.matches('a, button, [role="button"]') ? group : follow
    if (anchor.previousElementSibling !== button) anchor.before(button)
  }

  async function submit(author: BlockTarget) {
    if (!canBlock(currentAuthor(), author) || location.origin !== "https://www.douyin.com")
      return update()
    pending = author
    update()
    try {
      service ??= createUserService(page)
      const secUid = new URL(author.url).pathname.slice("/user/".length)
      const { status, reason } = await blockAuthor(service, secUid, () => {
        const current = currentAuthor()
        if (!preferences.getState().quickBlock || !sameAuthor(current, author)) return "changed"
        return current.following ? "following" : "ready"
      })
      if (status === "following") followedProfile = author
      if (status === "success" || status === "alreadyBlocked") blockedUrl = author.url
      prompt?.notice(
        blockMessages[preferences.getState().locale].notices[status](author.name, reason),
      )
      if (status === "success") advanceAfterBlock(author)
    } finally {
      pending = undefined
      update()
    }
  }

  button.onclick = (event) => {
    event.preventDefault()
    event.stopPropagation()
    if (button.disabled || dialog?.open || !target) return
    const author = currentAuthor()
    if (!canBlock(author, target)) return update()
    prompt ??= createPrompt()
    if (!prompt) return
    if (!author.url) return prompt.notice(blockMessages[preferences.getState().locale].noProfile)
    confirming = { ...author, url: author.url, clip: currentClip(author.follow) }
    dialog = prompt.open(author.name, () => {
      if (!dialog?.open || !confirming) return
      const selected = confirming
      confirming = undefined
      dialog.close()
      void submit(selected)
    })
    if (dialog)
      dialog.onclose = () => {
        if (!dialog?.open) confirming = undefined
      }
  }

  return { update, detached: () => !!target && (!target.follow.isConnected || !button.isConnected) }
}
