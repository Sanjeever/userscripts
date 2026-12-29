import { defineUserscript } from "@userscripts/config/vite"
import { scope } from "./scope.ts"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "douyin-evolved",
  author: "zebulmace",
  ...scope,
  version: manifest.version,
  name: { en: "Douyin Evolved", "zh-CN": "抖音增强" },
  description: {
    en: "Select the highest available quality, hold to speed up, skip feed ads, and customize Douyin navigation and live rooms.",
    "zh-CN": "自动选择最高可用画质，长按加速，跳过推荐流广告，自定义抖音导航和直播间。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
  entry: "src/main.ts",
})
