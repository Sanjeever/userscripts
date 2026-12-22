# Link Cleaner

[简体中文](README.zh-CN.md)

Open redirect wrapper links directly and remove tracking parameters from external links.

[Install Link Cleaner](https://github.com/Sanjeever/userscripts/releases/latest/download/link-cleaner.user.js)

- Open supported redirect links directly, including `link.zhihu.com`, `link.csdn.net`, `link.juejin.cn`, Google, Steam, Weibo, YouTube, and Facebook wrappers.
- Remove tracking parameters such as `utm_*`, `fbclid`, `gclid`, and common share parameters from external links. Links on the current site keep their parameters.

Use the Tampermonkey menu to turn link cleaning and each rule on or off, or switch between English and Simplified Chinese. Tampermonkey saves these settings. The script runs in matching HTTPS frames.

## Local build

Run `pnpm dev:link-cleaner` from the repository root and open the Vite address to install the development copy. For a standalone file, run `pnpm --filter @userscripts/link-cleaner build` and import `scripts/link-cleaner/dist/link-cleaner.user.js` in Tampermonkey.
