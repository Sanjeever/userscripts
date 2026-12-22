# 用户脚本集合

[English](README.md)

个人 Tampermonkey 脚本集合，支持整套安装，也可以按需单独安装。

## 安装

[安装用户脚本合集（All in One）](https://github.com/Sanjeever/userscripts/releases/latest/download/all-in-one.user.js)，即可在 HTTPS 网页上解除复制限制、净化外链、截图和显示密码，并在匹配页面启用 CSDN、X 和知乎增强。

从独立版切换时，请停用已安装的同功能脚本，并刷新已打开的标签页。合集单独保存偏好设置。脚本设置示例供开发参考，可以单独安装。

### 按需安装

| 脚本 | 适用网站 | 下载 |
| --- | --- | --- |
| [CSDN 增强](scripts/csdn-enhanced/README.zh-CN.md) | CSDN 博客与主站文章 | [`csdn-enhanced.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/csdn-enhanced.user.js) |
| [解除复制限制](scripts/copy-unlock/README.zh-CN.md) | HTTPS 网页 | [`copy-unlock.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/copy-unlock.user.js) |
| [DOM 截图](scripts/dom-screenshot/README.zh-CN.md) | HTTPS 网页 | [`dom-screenshot.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/dom-screenshot.user.js) |
| [外链净化](scripts/link-cleaner/README.zh-CN.md) | HTTPS 网页 | [`link-cleaner.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/link-cleaner.user.js) |
| [显示密码](scripts/show-password/README.zh-CN.md) | HTTPS 网页 | [`show-password.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/show-password.user.js) |
| 脚本设置示例 | `example.com` | [`starter-panel.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/starter-panel.user.js) |
| [X 增强](scripts/x-enhanced/README.zh-CN.md) | `x.com` | [`x-enhanced.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/x-enhanced.user.js) |
| [知乎清爽版](scripts/zhihu-enhanced/README.zh-CN.md) | 知乎、知乎专栏 | [`zhihu-enhanced.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/zhihu-enhanced.user.js) |

脚本随 [GitHub Release](https://github.com/Sanjeever/userscripts/releases) 发布后，即可使用对应的下载链接。启用 Tampermonkey 后打开 `.user.js` 链接。如果浏览器直接保存了文件，可以在 Tampermonkey 管理面板中导入。

## 开发

使用 [`.node-version`](.node-version) 指定的 Node.js 版本和 [`package.json`](package.json) 指定的 pnpm 版本。

```sh
pnpm install
```

| 脚本 | 开发命令 |
| --- | --- |
| 用户脚本合集 | `pnpm dev:all-in-one` |
| [CSDN 增强](scripts/csdn-enhanced/README.zh-CN.md) | `pnpm dev:csdn-enhanced` |
| [解除复制限制](scripts/copy-unlock/README.zh-CN.md) | `pnpm dev:copy-unlock` |
| [DOM 截图](scripts/dom-screenshot/README.zh-CN.md) | `pnpm dev:dom-screenshot` |
| [外链净化](scripts/link-cleaner/README.zh-CN.md) | `pnpm dev:link-cleaner` |
| 显示密码 | `pnpm dev:show-password` |
| 脚本设置示例 | `pnpm dev:starter-panel` |
| [X 增强](scripts/x-enhanced/README.zh-CN.md) | `pnpm dev:x-enhanced` |
| [知乎清爽版](scripts/zhihu-enhanced/README.zh-CN.md) | `pnpm dev:zhihu-enhanced` |

打开 Vite 输出的本地地址，通过页面上的链接在 Tampermonkey 中安装开发版。显示密码可在带有密码框的 HTTPS 网页上测试。测试脚本设置示例时，访问 [Example Domain](https://example.com/) 并打开 **Script settings**。

```sh
pnpm check
```

`pnpm check` 依次运行 Oxlint、Oxfmt 格式检查、TypeScript 检查、Vitest 和发布构建，并校验 `scripts/<script-id>/dist/` 中 `.user.js` 和 `.meta.js` 的版本、更新地址和 Base64 内嵌 `@icon`。可用 `pnpm lint` 单独运行代码检查，或用 `pnpm format` 格式化代码和配置。

## 添加脚本

1. 参考 [`scripts/starter-panel`](scripts/starter-panel)，为新脚本设置独立 ID、包名、版本、入口、匹配规则和权限。
2. 为界面和元数据提供英文、简体中文。默认使用英文，已保存的语言无效时也回退到英文。在脚本工作区添加图标图片，并在 Vite 配置的 `icon` 选项中指定文件 URL 和 MIME 类型。构建时会将图片作为 Base64 `@icon` 嵌入。
3. 从 [`packages/ui`](packages/ui) 引用共享组件，使用共享主题，将编译后的 CSS 放进脚本自己的 Shadow DOM。中性色、细边框和紧凑间距参考 [Refero Styles](https://styles.refero.design/style/f24daf3a-d43f-4dec-85a9-8ac1d5148a03)。
4. 在根目录 `package.json` 和双语 README 中添加 `dev:<script-id>` 命令。运行 `pnpm install` 更新工作区锁文件，再运行 `pnpm check`。脚本准备发布后，添加下载链接。

使用 `pnpm dlx shadcn@4.23.1 add <component> --cwd packages/ui` 将 shadcn/ui 组件添加到共享包。使用 Portal 的组件要传入脚本在 Shadow DOM 内的容器。组件新增的样式放入共享主题。

## 发布

用一条命令统一设置所有脚本的包版本。

```sh
pnpm release:version 1.0.1
```

编写 `docs/releases/<version>.md`，英文在前，简体中文在后。按脚本记录用户能感知的变化。日志和版本变更一起提交。该提交进入 `main` 且 `pnpm check` 通过后，打标签并推送标签。

```sh
git tag -a v1.0.1 -m "Release v1.0.1"
git push origin v1.0.1
```

GitHub Actions 校验所有脚本的包版本是否与标签一致，并用非空日志创建 Release。每次发布都附带所有脚本的 `.user.js` 和 `.meta.js`。Tampermonkey 通过已安装脚本的 `.meta.js` 检查 `@version`，发现新版本后下载 `.user.js`。首发后通过 GitHub 下载链接验证安装，新版发布后再验证更新。

## 许可证

[MIT 英文原文](LICENSE) · [简体中文译文](LICENSE.zh-CN.md)
