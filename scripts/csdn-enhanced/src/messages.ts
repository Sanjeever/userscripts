import type { Translations } from "@userscripts/core/i18n"

const en = {
  copy: "Copy code",
  markdown: "Copy as Markdown",
  more: "More copy options",
  ok: "Copied",
  error: "Copy failed",
  code: "Code",
  contents: "Contents",
  comments: "View comments",
  theme: "Reading theme",
  system: "System",
  light: "Light",
  dark: "Dark",
}
const messages: Translations<typeof en> = {
  en,
  "zh-CN": {
    copy: "复制代码",
    markdown: "复制为 Markdown",
    more: "更多复制选项",
    ok: "已复制",
    error: "复制失败",
    code: "代码",
    contents: "文章目录",
    comments: "查看评论",
    theme: "阅读主题",
    system: "跟随系统",
    light: "白天",
    dark: "暗黑",
  },
}
export const labels = messages[navigator.language.toLowerCase().startsWith("zh") ? "zh-CN" : "en"]
