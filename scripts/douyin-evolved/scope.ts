export const scope = {
  match: ["https://www.douyin.com/*", "https://live.douyin.com/*"],
  grant: [
    "unsafeWindow",
    "GM_addStyle",
    "GM_getValue",
    "GM_setValue",
    "GM_registerMenuCommand",
    "window.onurlchange",
  ],
  runAt: "document-start",
} satisfies import("@userscripts/config/vite").ScriptScope
