import { defineUserscript } from "@userscripts/config/vite"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "starter-panel",
  version: manifest.version,
  name: {
    en: "Starter Panel",
    "zh-CN": "脚本设置示例",
  },
  description: {
    en: "Open a sample settings panel with a persistent language preference on Example Domain.",
    "zh-CN": "在 Example Domain 上打开示例设置面板并保存语言偏好。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
  match: ["https://example.com/*"],
  grant: ["GM_getValue", "GM_setValue"],
})
