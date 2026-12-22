import type { Translations } from "@userscripts/core/i18n"
import type { PreferenceKey } from "./preferences"

type Messages = Record<PreferenceKey, string> & {
  switchLanguage: string
}

export const messages = {
  en: {
    enabled: "Enable link cleaning",
    unwrapRedirects: "Open redirect links directly",
    cleanTracking: "Remove tracking parameters",
    switchLanguage: "Switch to 简体中文",
  },
  "zh-CN": {
    enabled: "启用外链净化",
    unwrapRedirects: "中转链接直达",
    cleanTracking: "移除追踪参数",
    switchLanguage: "切换为 English",
  },
} satisfies Translations<Messages>
