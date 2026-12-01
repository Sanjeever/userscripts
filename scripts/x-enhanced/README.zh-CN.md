# X 增强

[English](README.md)

用于在桌面版 X 阅读「正在关注」时间线的 Tampermonkey 脚本。

- 进入首页时打开「正在关注」，选中后隐藏「为你推荐」。
- 在首页隐藏转发和引用推文，两项可分别开关。
- 隐藏已适配的 Grok 入口、Premium 推广和推荐关注模块。
- 隐藏浏览量和界面上的互动计数。回复、转发、点赞和书签按钮仍可使用。
- 在大屏幕上加宽首页时间线。可选的经典风格采用蓝色强调色和更紧凑的间距。

从 Tampermonkey 菜单打开 **X 增强设置**。更改即时生效并在标签页间同步。经典风格默认关闭。

## 本地安装

运行 `pnpm dev:x-enhanced`，打开 Vite 输出的地址安装开发版。如需独立文件，运行 `pnpm --filter @userscripts/x-enhanced build`，再将此工作区中的 `dist/x-enhanced.user.js` 导入 Tampermonkey。
