export const scope = {
  match: ["https://www.zhihu.com/*", "https://zhuanlan.zhihu.com/p/*"],
  connect: ["www.zhihu.com"],
  grant: [
    "GM_addStyle",
    "GM_addValueChangeListener",
    "GM_getValue",
    "GM_registerMenuCommand",
    "GM_setValue",
    "GM_unregisterMenuCommand",
    "GM_xmlhttpRequest",
    "window.onurlchange",
  ],
  runAt: "document-start",
} satisfies import("@userscripts/config/vite").ScriptScope
