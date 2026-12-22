import type { Translations } from "@userscripts/core/i18n"

interface Messages {
  enabled: string
  switchLanguage: string
}

export const messages = {
  en: {
    enabled: "Allow text copying and the context menu",
    switchLanguage: "Switch to 简体中文",
  },
  "zh-CN": {
    enabled: "解除复制和右键限制",
    switchLanguage: "切换为 English",
  },
} satisfies Translations<Messages>
