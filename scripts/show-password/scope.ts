export const scope = {
  allFrames: true,
  match: ["https://*/*"],
  grant: [
    "GM_getValue",
    "GM_setValue",
    "GM_addValueChangeListener",
    "GM_registerMenuCommand",
    "GM_unregisterMenuCommand",
  ],
} satisfies import("@userscripts/config/vite").ScriptScope
