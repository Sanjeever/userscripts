# Copy Unlock

[简体中文](README.zh-CN.md)

Allow text selection, copying, and the browser context menu on HTTPS pages. The script removes site selection styles and stops site handlers for copy, cut, context menu, and selection start events while keeping the browser's native actions.

[Install Copy Unlock](https://github.com/Sanjeever/userscripts/releases/latest/download/copy-unlock.user.js)

Use the Tampermonkey menu to turn the script on or off and switch between English and Simplified Chinese. Tampermonkey saves both settings. The script runs in matching HTTPS frames.

## Local build

Run `pnpm dev:copy-unlock` from the repository root and open the Vite address to install the development copy. For a standalone file, run `pnpm --filter @userscripts/copy-unlock build` and import `scripts/copy-unlock/dist/copy-unlock.user.js` in Tampermonkey.
