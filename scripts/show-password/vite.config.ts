import { defineUserscript } from "@userscripts/config/vite"
import manifest from "./package.json" with { type: "json" }

export default defineUserscript({
  id: "show-password",
  version: manifest.version,
  entry: "src/main.ts",
  allFrames: true,
  ui: false,
  name: {
    en: "Show Password",
    "zh-CN": "显示密码",
  },
  description: {
    en: "Temporarily reveal a password field on HTTPS pages by hovering, clicking, double-clicking, or Ctrl-clicking.",
    "zh-CN": "在 HTTPS 网页上通过悬浮、单击、双击或 Ctrl 加单击临时显示密码框内容。",
  },
  icon: { file: new URL("./icon.svg", import.meta.url), type: "image/svg+xml" },
  match: ["https://*/*"],
  grant: [
    "GM_getValue",
    "GM_setValue",
    "GM_addValueChangeListener",
    "GM_registerMenuCommand",
    "GM_unregisterMenuCommand",
  ],
})
