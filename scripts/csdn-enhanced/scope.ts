export const scope = {
  match: ["https://blog.csdn.net/*/article/details/*", "https://www.csdn.net/article/*"],
  grant: ["GM_addStyle", "GM_getValue", "GM_setValue", "GM_addValueChangeListener"],
} satisfies import("@userscripts/config/vite").ScriptScope
