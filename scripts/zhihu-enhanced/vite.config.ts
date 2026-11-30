import { defineUserscript } from "@userscripts/config/vite"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "zhihu-enhanced",
  version: manifest.version,
  name: { en: "Zhihu Enhanced", "zh-CN": "知乎清爽版" },
  description: {
    en: "A cleaner Zhihu with wider layouts, content filters, and direct external links.",
    "zh-CN": "改善知乎阅读排版，隐藏推广，支持个人屏蔽和站外直链。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
  match: ["https://www.zhihu.com/*", "https://zhuanlan.zhihu.com/p/*"],
  grant: ["GM_addStyle", "window.onurlchange"],
  entry: "src/main.ts",
})
