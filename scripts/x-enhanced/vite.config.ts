import { defineUserscript } from "@userscripts/config/vite"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "x-enhanced",
  version: manifest.version,
  name: {
    en: "X Enhanced",
    "zh-CN": "X 增强",
  },
  description: {
    en: "Keep your Following timeline and simplify reading on X.",
    "zh-CN": "固定「正在关注」时间线，简化 X 的阅读界面。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
  match: ["https://x.com/*"],
  grant: [
    "GM_addStyle",
    "GM_getValue",
    "GM_setValue",
    "GM_addValueChangeListener",
    "GM_registerMenuCommand",
    "window.onurlchange",
  ],
  entry: "src/main.ts",
})
