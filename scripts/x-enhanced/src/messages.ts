import { type Locale, type Translations } from "@userscripts/core/i18n"
import type { PreferenceKey } from "./preferences"

type Messages = Record<PreferenceKey, string> & {
  settings: string
  close: string
  timeline: string
  interface: string
  appearance: string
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
    hideGrok: "Hide Grok",
    hidePremium: "Hide Premium",
    hideFollowSuggestions: "Hide follow suggestions",
    hideViews: "Hide view counts",
    hideEngagementCounts: "Hide interaction counts",
    wideTimeline: "Widen the home timeline",
    classicStyle: "Classic Twitter styling",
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
    hideGrok: "隐藏 Grok",
    hidePremium: "隐藏 Premium",
    hideFollowSuggestions: "隐藏推荐关注",
    hideViews: "隐藏浏览量",
    hideEngagementCounts: "隐藏互动计数",
    wideTimeline: "加宽首页时间线",
    classicStyle: "经典 Twitter 风格",
  },
}

const language = document.documentElement.lang || navigator.language
export const locale: Locale = /^zh(?:-|$)/iu.test(language) ? "zh-CN" : "en"
export const copy = messages[locale]
