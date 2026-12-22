import { defineUserscript } from "@userscripts/config/vite"
import { scope } from "./scope.ts"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "link-cleaner",
  ...scope,
  version: manifest.version,
  entry: "src/main.ts",
  ui: false,
  name: {
    en: "Link Cleaner",
    "zh-CN": "外链净化",
  },
  description: {
    en: "Open redirect wrapper links directly and remove tracking parameters from external links.",
    "zh-CN": "跳过外链中转页，并移除外部链接中的追踪参数。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
})
