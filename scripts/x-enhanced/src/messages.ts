import { type Locale, type Translations } from "@userscripts/core/i18n"
import type { PreferenceKey } from "./preferences"

type Messages = Record<PreferenceKey, string> & {
  settings: string
  close: string
  timeline: string
  authorPresets: string
  authorRules: string
  authorRulesHelp: string
  invalidAuthorHandle: string
  saveAuthorRules: string
  interface: string
  appearance: string
  copyPostMarkdown: string
  postCopied: string
  postCopyFailed: string
}

const messages: Translations<Messages> = {
  en: {
    settings: "X Enhanced settings",
    close: "Close",
    timeline: "Home timeline",
    interface: "Interface",
    appearance: "Appearance",
    followingOnly: "Use Following and hide For you",
    hideReposts: "Hide reposted posts",
    hideQuotes: "Hide quote posts",
    filterAuthors: "Filter by author",
    authorPresets: "Display name presets",
    authorPresetMtf: "MTF / Male-to-female",
    authorPresetTransWoman: "Trans woman / Trans women",
    authorPresetChinese: "跨女 / 跨性别女性",
    authorPresetTransFlag: "Transgender flag 🏳️‍⚧️",
    authorRules: "Custom rules",
    authorRulesHelp:
      "One rule per line. Use @username for an exact account match or enter a display name keyword.",
    invalidAuthorHandle: "After @, use 1–15 letters (A–Z), numbers, or underscores.",
    saveAuthorRules: "Save rules",
    hideGrok: "Hide Grok",
    hidePremium: "Hide Premium",
    hideFollowSuggestions: "Hide follow suggestions",
    hideViews: "Hide view counts",
    hideEngagementCounts: "Hide interaction counts",
    wideTimeline: "Widen the home timeline",
    classicStyle: "Classic Twitter styling",
    showExactTime: "Show exact post time",
    copyPostMarkdown: "Copy post as Markdown",
    postCopied: "Copied post as Markdown",
    postCopyFailed: "Could not copy this post",
  },
  "zh-CN": {
    settings: "X 增强设置",
    close: "关闭",
    timeline: "首页时间线",
    interface: "界面",
    appearance: "外观",
    followingOnly: "使用「正在关注」并隐藏「为你推荐」",
    hideReposts: "隐藏转发",
    hideQuotes: "隐藏引用推文",
    filterAuthors: "按作者过滤",
    authorPresets: "显示名预设",
    authorPresetMtf: "MTF / Male-to-female",
    authorPresetTransWoman: "Trans woman / Trans women",
    authorPresetChinese: "跨女 / 跨性别女性",
    authorPresetTransFlag: "跨性别旗帜 🏳️‍⚧️",
    authorRules: "自定义规则",
    authorRulesHelp: "每行一条。输入 @用户名 精确匹配账号，或输入关键词匹配显示名。",
    invalidAuthorHandle: "@ 后须为 1 到 15 个英文字母、数字或下划线。",
    saveAuthorRules: "保存规则",
    hideGrok: "隐藏 Grok",
    hidePremium: "隐藏 Premium",
    hideFollowSuggestions: "隐藏推荐关注",
    hideViews: "隐藏浏览量",
    hideEngagementCounts: "隐藏互动计数",
    wideTimeline: "加宽首页时间线",
    classicStyle: "经典 Twitter 风格",
    showExactTime: "显示精确发布时间",
    copyPostMarkdown: "复制推文为 Markdown",
    postCopied: "已复制为 Markdown",
    postCopyFailed: "无法复制这条推文",
  },
}

const language =
  (typeof document !== "undefined" && document.documentElement.lang) ||
  (typeof navigator !== "undefined" ? navigator.language : "") ||
  "en"
export const locale: Locale = /^zh(?:-|$)/iu.test(language) ? "zh-CN" : "en"
export const copy = messages[locale]
