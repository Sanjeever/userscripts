# DOM 截图

[English](README.md)

将网页元素、可见区域或框选范围保存为 1× 或 2× 图片。[安装 DOM 截图](https://github.com/Sanjeever/userscripts/releases/latest/download/dom-screenshot.user.js)。

1. 在 HTTPS 网页上，从 Tampermonkey 菜单打开「截图」。
2. 选择「元素」「可见区域」或「框选」。元素模式下，用上下方向键切换选中层级。框选模式下，拖动选出范围，再移动或调整选框。方向键可移动选框，Shift 加方向键可调整大小。
3. 核对预览后，选择「复制图片」，或以 PNG、JPEG、WebP 格式下载。可用「裁剪」「矩形」或「马赛克」在图片上拖动编辑结果，「撤销」移除最近一次编辑。选择「重新选择」可回到选区，按 Esc 可关闭。

在截图工具条的设置菜单中切换语言，或启用 **Alt+Shift+X** 快捷键。图片在本地生成，截图会遮盖输入框和文本域中的值。网页正文、下拉框选中项和图片仍可能包含敏感信息。

跨源框架会显示占位内容。受浏览器或站点策略影响，部分图片、字体或视频帧可能无法捕获。剪贴板访问被拒绝时，可以下载图片。复制图片固定使用 PNG。严格的网页图片策略可能阻止 PNG 导出。

## 开发

在仓库根目录运行 `pnpm dev:dom-screenshot`，打开 Vite 输出的地址，通过页面链接安装 Tampermonkey 开发版。验证独立发布产物时，运行 `pnpm --filter @userscripts/dom-screenshot build`，再导入当前工作区的 `dist/dom-screenshot.user.js`。

捕获适配器使用 [SnapDOM](https://github.com/zumerlab/snapdom)。运行 `pnpm test scripts/dom-screenshot/src/geometry.test.ts` 可检查选区坐标逻辑。
