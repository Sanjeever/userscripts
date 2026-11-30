import type { Translations } from "@userscripts/core/i18n"

interface Messages {
  settings: string
  language: string
}

export const messages = {
  en: {
    settings: "Script settings",
    language: "Language",
  },
  "zh-CN": {
    settings: "脚本设置",
    language: "界面语言",
  },
} satisfies Translations<Messages>
