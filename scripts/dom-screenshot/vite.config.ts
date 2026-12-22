import { defineUserscript } from "@userscripts/config/vite"
import { scope } from "./scope.ts"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "dom-screenshot",
  ...scope,
  version: manifest.version,
  name: { en: "DOM Screenshot", "zh-CN": "DOM 截图" },
  description: {
    en: "Capture an element, the visible page, or a region and save it as PNG, JPEG, or WebP.",
    "zh-CN": "截取网页元素、可见区域或框选范围，保存为 PNG、JPEG 或 WebP。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
})
