import { defineUserscript } from "@userscripts/config/vite"
import manifest from "./package.json" with { type: "json" }
import { features } from "./src/features.ts"

export default defineUserscript({
  id: "all-in-one",
  author: "Sanjeever, zebulmace",
  version: manifest.version,
  name: { en: "All in One", "zh-CN": "用户脚本合集" },
  description: {
    en: "Use Copy Unlock, Link Cleaner, DOM Screenshot, and Show Password on HTTPS pages, with enhancements for CSDN, Douyin, X, and Zhihu.",
    "zh-CN":
      "在 HTTPS 网页上解除复制限制、净化外链、截图和显示密码，并按网站启用 CSDN、抖音、X 和知乎增强。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
  entry: "src/main.ts",
  match: ["https://*/*"],
  allFrames: true,
  runAt: "document-start",
  grant: [...new Set(features.flatMap(({ scope }) => scope.grant ?? []))],
  connect: [...new Set(features.flatMap(({ scope }) => scope.connect ?? []))],
})
