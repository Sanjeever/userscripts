# X Enhanced

[简体中文](README.zh-CN.md)

A Tampermonkey script for reading the Following timeline on desktop X.

- Open Following on Home and hide For you once Following is active.
- Hide reposts and quote posts on Home with independent switches.
- Hide posts on Home by exact `@username` or display name keyword. Author filtering is off by default.
- Hide Grok, Premium promotions, and follow suggestions in supported parts of the interface.
- Hide view counts. Interaction counts are visible by default and can be hidden in settings.
- Widen the Home timeline on large screens. The optional classic styling uses blue accents and tighter spacing.
- Show the exact post time next to the relative timestamp. This can be turned off in settings.
- Each post has an **MD** button that copies the author, date, text, and link as Markdown.

Open **X Enhanced settings** in the Tampermonkey menu. Changes apply immediately and persist across tabs. Classic styling is off by default.

Turn on **Filter by author**, enter one custom rule per line, and select **Save rules**. Display name rules match text without regard to case. Filtering runs in the browser and uses the original post author for reposts and the quoting author for quote posts.

## Local installation

Run `pnpm dev:x-enhanced` and open the Vite address to install the development copy. For a standalone file, run `pnpm --filter @userscripts/x-enhanced build` and import `dist/x-enhanced.user.js` from this workspace in Tampermonkey.
