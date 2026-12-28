import { scope as copyUnlock } from "@userscripts/copy-unlock/scope"
import { scope as csdn } from "@userscripts/csdn-enhanced/scope"
import { scope as screenshot } from "@userscripts/dom-screenshot/scope"
import { scope as douyin } from "@userscripts/douyin-evolved/scope"
import { scope as linkCleaner } from "@userscripts/link-cleaner/scope"
import { scope as password } from "@userscripts/show-password/scope"
import { scope as x } from "@userscripts/x-enhanced/scope"
import { scope as zhihu } from "@userscripts/zhihu-enhanced/scope"
import type { ScriptScope } from "@userscripts/config/vite"

export const features: { scope: ScriptScope; load: () => Promise<unknown> }[] = [
  { scope: copyUnlock, load: () => import("@userscripts/copy-unlock/entry") },
  { scope: csdn, load: () => import("@userscripts/csdn-enhanced/entry") },
  { scope: screenshot, load: () => import("@userscripts/dom-screenshot/entry") },
  { scope: douyin, load: () => import("@userscripts/douyin-evolved/entry") },
  { scope: linkCleaner, load: () => import("@userscripts/link-cleaner/entry") },
  { scope: password, load: () => import("@userscripts/show-password/entry") },
  { scope: x, load: () => import("@userscripts/x-enhanced/entry") },
  { scope: zhihu, load: () => import("@userscripts/zhihu-enhanced/entry") },
]
