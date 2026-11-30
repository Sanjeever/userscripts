# 显示密码

[English](README.md)

临时显示 HTTPS 网页上的密码框内容，支持动态加载的表单和符合匹配规则的 HTTPS iframe。

[安装显示密码](https://github.com/Sanjeever/userscripts/releases/latest/download/show-password.user.js)

在脚本的 Tampermonkey 菜单中选择模式。勾号标明当前模式，也可通过同一菜单切换英文和简体中文。

| 模式 | 操作 |
| --- | --- |
| 悬浮（默认） | 鼠标在密码框上停留 500 毫秒后显示，移出后遮蔽。 |
| 双击 | 双击密码框显示，再次双击遮蔽。 |
| 单击 | 单击密码框显示，再次单击遮蔽。 |
| Ctrl 加单击 | 按住 Ctrl 并单击密码框，切换显示状态。macOS 通常将这个手势识别为右键单击。 |

每次显示一个密码框。密码框失焦、按下 **Esc**、切换标签页或提交表单时会恢复遮蔽。密码留在原输入框内。Tampermonkey 保存当前模式和菜单语言。

## 本地构建

在仓库根目录运行 `pnpm --filter @userscripts/show-password build`，然后将 `scripts/show-password/dist/show-password.user.js` 导入 Tampermonkey。开发时运行 `pnpm --filter @userscripts/show-password dev`，通过 Vite 输出的本地地址打开安装页面。

交互设计参考 [ShowPassword](https://github.com/a161803398/ShowPassword)。
