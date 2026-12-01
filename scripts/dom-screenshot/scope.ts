export const scope = {
  match: ["https://*/*"],
  grant: ["GM_registerMenuCommand", "GM_getValue", "GM_setValue"],
} satisfies import("@userscripts/config/vite").ScriptScope
