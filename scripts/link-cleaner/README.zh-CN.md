# 外链净化

[English](README.md)

跳过外链中转页，并移除外部链接中的追踪参数。

[安装外链净化](https://github.com/Sanjeever/userscripts/releases/latest/download/link-cleaner.user.js)

- 跳过常见中转链接，包括 `link.zhihu.com`、`link.csdn.net`、`link.juejin.cn`，以及 Google、Steam、微博、YouTube 和 Facebook 的中转页。
- 移除外部链接中的 `utm_*`、`fbclid`、`gclid` 和常见分享参数。当前网站内的链接保持原有参数。

在脚本的 Tampermonkey 菜单中开关外链净化和各项规则，或切换英文和简体中文。Tampermonkey 会保存这些设置。脚本在匹配的 HTTPS 框架中运行。

## 本地构建

在仓库根目录运行 `pnpm dev:link-cleaner`，打开 Vite 输出的地址安装开发版。如需独立文件，运行 `pnpm --filter @userscripts/link-cleaner build`，再将 `scripts/link-cleaner/dist/link-cleaner.user.js` 导入 Tampermonkey。
