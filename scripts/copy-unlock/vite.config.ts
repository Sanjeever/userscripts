import { defineUserscript } from "@userscripts/config/vite"
import { scope } from "./scope.ts"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "copy-unlock",
  ...scope,
  version: manifest.version,
  entry: "src/main.ts",
  ui: false,
  name: {
    en: "Copy Unlock",
    "zh-CN": "解除复制限制",
  },
  description: {
    en: "Allow text selection, copying, and the browser context menu on HTTPS pages.",
    "zh-CN": "解除 HTTPS 网页对文字选择、复制和浏览器右键菜单的限制。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
})
