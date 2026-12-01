import { defineUserscript } from "@userscripts/config/vite"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "csdn-enhanced",
  version: manifest.version,
  name: { en: "CSDN Enhanced", "zh-CN": "CSDN 增强" },
  description: {
    en: "Read CSDN articles without distractions, browse code blocks and copy snippets with their source.",
    "zh-CN": "净化 CSDN 文章，按章节浏览代码，一键复制代码或带出处的 Markdown。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
  match: ["https://blog.csdn.net/*/article/details/*", "https://www.csdn.net/article/*"],
  grant: ["GM_addStyle", "GM_getValue", "GM_setValue", "GM_addValueChangeListener"],
})
