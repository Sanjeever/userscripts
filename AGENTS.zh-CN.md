# 仓库开发约定

[English](AGENTS.md)

- 代码、注释、标识符和 Conventional Commits 提交信息使用英文。
- 使用 pnpm workspace，通过 workspace catalog 共用依赖版本。
- 每个可安装脚本放在 `scripts/<script-id>`，并提供根目录 `dev:<script-id>` 命令。包版本、Vite 入口、匹配规则、权限和翻译放在各自的工作区。
- 新增供用户使用的脚本时，在 `scripts/all-in-one/src/features.ts` 中登记，复用该脚本工作区的入口和运行范围。`starter-panel` 等开发示例单独保留。修改网址匹配规则、权限、iframe 支持或启动时机时，同时验证独立版和合集的行为。
- 使用 `@userscripts/config/vite` 构建脚本。发布后保持脚本 ID、默认 `@name`、`@namespace` 和产物文件名稳定。
- 每个发布的脚本都要有自己的图标。将图标源文件放在脚本工作区，并在两份发布产物的 `@icon` 中嵌入 Base64 图片数据 URL。
- 用户可见文案、无障碍标签、菜单命令和脚本元数据需要英文和简体中文。使用 `@userscripts/core/i18n` 提供的类型约束，两种语言的 Markdown 文档同步维护。
- 参考 Refero Styles，复用 `packages/ui` 中的设计变量和 shadcn/ui 组件。脚本样式和 UI Portal 留在脚本自己的 Shadow DOM 内。
- 根据实际用途设置 `@match` 和 GM 权限。使用 Tampermonkey 存储 API 持久化脚本偏好，使用 Zustand 管理响应式状态。
- 提交 PR 或打发布标签前运行 `pnpm check`。发版时用 `pnpm release:version <version>` 统一设置所有脚本的包版本。
- 打 `v<version>` 标签前，将 `docs/releases/<version>.md` 和脚本版本变更一并提交。按脚本记录用户能感知的变化，同一文件中英文在前、简体中文在后。GitHub Actions 使用标签对应的日志作为 Release 正文。
- 每个稳定 GitHub Release 都要附上全部已发布脚本的产物对。参见 [发布流程](README.zh-CN.md#发布)。
