# DOM Screenshot

[简体中文](README.zh-CN.md)

Capture a page element, the visible page, or a custom region as a 1× or 2× image. [Install DOM Screenshot](https://github.com/Sanjeever/userscripts/releases/latest/download/dom-screenshot.user.js).

1. On an HTTPS page, open **Take screenshot** from the Tampermonkey menu.
2. Choose **Element**, **Visible page**, or **Region**. In Element mode, use the up and down arrow keys to change the selection level. In Region mode, drag to select, then move or resize the box. The arrow keys move it, and Shift plus an arrow key resizes it.
3. Check the preview, then choose **Copy image** or download it as PNG, JPEG, or WebP. Use **Crop**, **Rectangle**, or **Mosaic** and drag on the image to edit the result. **Undo** removes the latest edit. Select **Reselect** to return to the page, or press Esc to close.

The picker’s settings menu lets you change the language and enable the **Alt+Shift+X** shortcut. The script generates images locally and masks input and textarea values in the capture. Page text, selected options, and images may still contain sensitive information.

Cross-origin frames appear as placeholders. Some images, fonts, or video frames may be unavailable because of browser or site policy. If the browser declines clipboard access, download the image. Copying always uses PNG. Pages with a strict image policy may prevent image export.

## Develop

Run `pnpm dev:dom-screenshot` from the repository root and open the Vite URL for the Tampermonkey install link. To test the standalone release artifact, run `pnpm --filter @userscripts/dom-screenshot build` and import `dist/dom-screenshot.user.js` from this workspace.

The capture adapter uses [SnapDOM](https://github.com/zumerlab/snapdom). The geometry tests run with `pnpm test scripts/dom-screenshot/src/geometry.test.ts`.
