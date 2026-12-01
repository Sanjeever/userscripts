# X Enhanced

[简体中文](README.zh-CN.md)

A Tampermonkey script for reading the Following timeline on desktop X.

- Open Following on Home and hide For you once Following is active.
- Hide reposts and quote posts on Home with independent switches.
- Hide Grok, Premium promotions, and follow suggestions in supported parts of the interface.
- Hide view counts and visible interaction counts. Reply, repost, like, and bookmark buttons remain available.
- Widen the Home timeline on large screens. The optional classic styling uses blue accents and tighter spacing.

Open **X Enhanced settings** in the Tampermonkey menu. Changes apply immediately and persist across tabs. Classic styling is off by default.

## Local installation

Run `pnpm dev:x-enhanced` and open the Vite address to install the development copy. For a standalone file, run `pnpm --filter @userscripts/x-enhanced build` and import `dist/x-enhanced.user.js` from this workspace in Tampermonkey.
