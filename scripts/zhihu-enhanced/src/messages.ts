import { resolveLocale, type Translations } from "@userscripts/core/i18n"
import type { AppearanceMode } from "./preferences"

interface Messages {
  settings: string
  close: string
  appearance: string
  appearanceOptions: Record<AppearanceMode, string>
  wideLayout: string
  collapseOnBlankClick: string
  keywords: string
  keywordInput: string
  authors: string
  authorInput: string
  add: string
  adding: string
  remove: string
  removeItem: (name: string) => string
  invalidProfile: string
  unavailableProfile: string
  blockAuthor: string
  unblockAuthor: string
  showResults: (count: number) => string
  hideResults: (count: number) => string
  pause: string
  resume: string
  publishedOn: (date: string) => string
  contents: string
}

const messages = {
  en: {
    settings: "Zhihu Enhanced settings",
    close: "Close",
    appearance: "Appearance",
    appearanceOptions: { system: "Follow system", light: "Light", dark: "Dark" },
    wideLayout: "Wider reading layout",
    collapseOnBlankClick: "Collapse content on blank clicks",
    keywords: "Blocked keywords",
    keywordInput: "Keyword in titles",
    authors: "Blocked authors",
    authorInput: "Zhihu profile link",
    add: "Add",
    adding: "Adding…",
    remove: "Remove",
    removeItem: (name) => `Remove ${name}`,
    invalidProfile: "Enter a Zhihu profile link.",
    unavailableProfile: "Could not verify this author. Try again later.",
    blockAuthor: "Block author",
    unblockAuthor: "Unblock author",
    showResults: (count) => `Show blocked results (${count})`,
    hideResults: (count) => `Hide blocked results (${count})`,
    pause: "Pause enhancements on this page",
    resume: "Resume enhancements on this page",
    publishedOn: (date) => `Published ${date}`,
    contents: "Contents",
  },
  "zh-CN": {
    settings: "知乎清爽版设置",
    close: "关闭",
    appearance: "外观",
    appearanceOptions: { system: "跟随系统", light: "白天", dark: "夜间" },
    wideLayout: "舒展阅读布局",
    collapseOnBlankClick: "点击空白处折叠",
    keywords: "屏蔽词",
    keywordInput: "标题关键词",
    authors: "屏蔽作者",
    authorInput: "知乎个人主页链接",
    add: "添加",
    adding: "添加中…",
    remove: "移除",
    removeItem: (name) => `移除 ${name}`,
    invalidProfile: "请输入知乎个人主页链接。",
    unavailableProfile: "无法确认作者身份，请稍后重试。",
    blockAuthor: "屏蔽作者",
    unblockAuthor: "取消屏蔽",
    showResults: (count) => `显示已屏蔽结果（${count}）`,
    hideResults: (count) => `隐藏已屏蔽结果（${count}）`,
    pause: "暂停本页增强",
    resume: "恢复本页增强",
    publishedOn: (date) => `发布于 ${date}`,
    contents: "目录",
  },
} satisfies Translations<Messages>

const browserLanguage = navigator.language
export const locale = resolveLocale(
  browserLanguage.toLowerCase().startsWith("zh") ? "zh-CN" : browserLanguage,
)
export const copy = messages[locale]
