import { defineUserscript } from "@userscripts/config/vite"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "dom-screenshot",
  version: manifest.version,
  name: { en: "DOM Screenshot", "zh-CN": "DOM 截图" },
  description: {
    en: "Capture an element, the visible page, or a region and copy or save a PNG.",
    "zh-CN": "截取网页元素、可见区域或框选范围，并复制或下载 PNG。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
  match: ["https://*/*"],
  grant: ["GM_registerMenuCommand", "GM_getValue", "GM_setValue"],
})
