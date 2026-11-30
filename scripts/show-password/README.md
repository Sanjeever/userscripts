# Show Password

[简体中文](README.zh-CN.md)

Temporarily reveal a password field on HTTPS pages, including dynamically loaded forms and matching HTTPS iframes.

[Install Show Password](https://github.com/Sanjeever/userscripts/releases/latest/download/show-password.user.js)

Choose a mode from the script's Tampermonkey menu. A check mark identifies the active mode. The same menu lets you switch between English and Simplified Chinese.

| Mode | Behavior |
| --- | --- |
| Hover (default) | Keep the pointer over the password field for 500 ms. Moving away conceals the password. |
| Double-click | Double-click the field to reveal it. Double-click again to conceal it. |
| Click | Click the field to reveal it. Click again to conceal it. |
| Ctrl-click | Hold Ctrl and click the field to toggle visibility. macOS usually treats Ctrl-click as a secondary click. |

The script reveals one field at a time. Losing focus, pressing **Esc**, switching tabs, or submitting the form conceals the password. The password stays in the original field. Tampermonkey stores the chosen mode and menu language.

## Build locally

From the repository root, run `pnpm --filter @userscripts/show-password build` and import `scripts/show-password/dist/show-password.user.js` into Tampermonkey. For development, run `pnpm --filter @userscripts/show-password dev` and open the local address printed by Vite to find the install link.

The interaction design draws on [ShowPassword](https://github.com/a161803398/ShowPassword).
