export const scope = {
  match: ["https://x.com/*"],
  grant: [
    "GM_addStyle",
    "GM_getValue",
    "GM_setValue",
    "GM_addValueChangeListener",
    "GM_registerMenuCommand",
    "window.onurlchange",
  ],
} satisfies import("@userscripts/config/vite").ScriptScope
