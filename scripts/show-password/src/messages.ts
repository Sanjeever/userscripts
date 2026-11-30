import type { Translations } from "@userscripts/core/i18n"
import type { RevealMode } from "./visibility"

interface Messages {
  modes: Record<RevealMode, string>
  switchLanguage: string
}

export const messages = {
  en: {
    modes: {
      hover: "Reveal on hover",
      "double-click": "Reveal on double-click",
      click: "Reveal on click",
      "ctrl-click": "Reveal on Ctrl-click",
    },
    switchLanguage: "Switch to 简体中文",
  },
  "zh-CN": {
    modes: {
      hover: "悬浮显示",
      "double-click": "双击显示",
      click: "单击显示",
      "ctrl-click": "Ctrl 加单击显示",
    },
    switchLanguage: "切换为 English",
  },
} satisfies Translations<Messages>
