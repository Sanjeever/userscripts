# 解除复制限制

[English](README.md)

解除 HTTPS 网页对文字选择、复制和浏览器右键菜单的限制。脚本移除网站的选择样式，并阻止网站对复制、剪切、右键菜单和选择开始事件的监听，同时保留浏览器原生操作。

[安装解除复制限制](https://github.com/Sanjeever/userscripts/releases/latest/download/copy-unlock.user.js)

在脚本的 Tampermonkey 菜单中开关功能，或切换英文和简体中文。Tampermonkey 会保存这两项设置。脚本在匹配的 HTTPS 框架中运行。

## 本地构建

在仓库根目录运行 `pnpm dev:copy-unlock`，打开 Vite 输出的地址安装开发版。如需独立文件，运行 `pnpm --filter @userscripts/copy-unlock build`，再将 `scripts/copy-unlock/dist/copy-unlock.user.js` 导入 Tampermonkey。
