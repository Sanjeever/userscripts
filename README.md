# Userscripts

[简体中文](README.zh-CN.md)

A collection of personal Tampermonkey scripts, available together or individually.

## Install

[All in One](https://github.com/Sanjeever/userscripts/releases/latest/download/all-in-one.user.js) combines Copy Unlock, Link Cleaner, DOM Screenshot, and Show Password on HTTPS pages. It loads the CSDN, Douyin, X, and Zhihu enhancements only on their respective sites.

Open a `.user.js` link with [Tampermonkey](https://www.tampermonkey.net/) enabled or import the local file from its dashboard.

[@zebulmace](https://github.com/zebulmace) contributed [Douyin Evolved and its All in One integration](https://github.com/Sanjeever/userscripts/pull/1) after v1.2.0. If the [latest release](https://github.com/Sanjeever/userscripts/releases/latest) has no `douyin-evolved.user.js` asset, [build the standalone script or All in One locally](#build-installable-scripts).

If you switch from individual scripts, disable their copies and reload open tabs. The combined script has its own preferences. Starter Panel is a development example available separately.

### Individual scripts

| Script | Target | Download |
| --- | --- | --- |
| [CSDN Enhanced](scripts/csdn-enhanced/README.md) | CSDN blog and main-site articles | [`csdn-enhanced.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/csdn-enhanced.user.js) |
| [Copy Unlock](scripts/copy-unlock/README.md) | HTTPS pages | [`copy-unlock.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/copy-unlock.user.js) |
| [DOM Screenshot](scripts/dom-screenshot/README.md) | HTTPS pages | [`dom-screenshot.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/dom-screenshot.user.js) |
| [Douyin Evolved](scripts/douyin-evolved/README.md) | `www.douyin.com` and `live.douyin.com` | [Build locally](#build-installable-scripts) |
| [Link Cleaner](scripts/link-cleaner/README.md) | HTTPS pages | [`link-cleaner.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/link-cleaner.user.js) |
| [Show Password](scripts/show-password/README.md) | HTTPS pages | [`show-password.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/show-password.user.js) |
| Starter Panel | `example.com` | [`starter-panel.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/starter-panel.user.js) |
| [X Enhanced](scripts/x-enhanced/README.md) | `x.com` | [`x-enhanced.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/x-enhanced.user.js) |
| [Zhihu Enhanced](scripts/zhihu-enhanced/README.md) | Zhihu and Zhihu Columns | [`zhihu-enhanced.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/zhihu-enhanced.user.js) |

## Build installable scripts

Use the Node.js version in [`.node-version`](.node-version) and the pnpm version in [`package.json`](package.json). If you have already cloned the repository, start with `pnpm install` in its root directory.

```sh
git clone https://github.com/Sanjeever/userscripts.git
cd userscripts
pnpm install --frozen-lockfile
```

| Build | Command | File to import into Tampermonkey |
| --- | --- | --- |
| Douyin Evolved only | `pnpm --filter @userscripts/douyin-evolved build` | `scripts/douyin-evolved/dist/douyin-evolved.user.js` |
| All in One | `pnpm --filter @userscripts/all-in-one build` | `scripts/all-in-one/dist/all-in-one.user.js` |
| Every workspace | `pnpm build` | `scripts/<script-id>/dist/<script-id>.user.js` for each script |

Each build also writes a `.meta.js` file for update checks. Install only the `.user.js` file. Both files point to the latest GitHub Release for updates. For another standalone script, replace `douyin-evolved` with its directory name under `scripts/`.

Run `pnpm check` for the full suite. It runs Oxlint, the Oxfmt format check, TypeScript, Vitest, and all builds, then verifies the version, update URLs, and embedded Base64 `@icon` in every asset pair. To verify existing builds alone, run `pnpm check:assets` after building all workspaces.

## Develop

After [installing dependencies](#build-installable-scripts), start the Vite development server for the script you want to edit.

| Script | Development command |
| --- | --- |
| All in One | `pnpm dev:all-in-one` |
| [CSDN Enhanced](scripts/csdn-enhanced/README.md) | `pnpm dev:csdn-enhanced` |
| [Copy Unlock](scripts/copy-unlock/README.md) | `pnpm dev:copy-unlock` |
| [DOM Screenshot](scripts/dom-screenshot/README.md) | `pnpm dev:dom-screenshot` |
| [Douyin Evolved](scripts/douyin-evolved/README.md) | `pnpm dev:douyin-evolved` |
| [Link Cleaner](scripts/link-cleaner/README.md) | `pnpm dev:link-cleaner` |
| Show Password | `pnpm dev:show-password` |
| Starter Panel | `pnpm dev:starter-panel` |
| [X Enhanced](scripts/x-enhanced/README.md) | `pnpm dev:x-enhanced` |
| [Zhihu Enhanced](scripts/zhihu-enhanced/README.md) | `pnpm dev:zhihu-enhanced` |

Open the local address printed by Vite and follow its install link in Tampermonkey. Test Show Password on an HTTPS page with a password field. For Starter Panel, visit [Example Domain](https://example.com/) and open **Script settings**.

Run `pnpm lint` for linting alone or `pnpm format` to apply Oxfmt to code and configuration.

## Add a script

1. Use [`scripts/starter-panel`](scripts/starter-panel) as a starting point. Give the script its own ID, package name, version, entry, match patterns, and grants.
2. Supply English and Simplified Chinese UI strings and metadata. English is the default and the fallback for an invalid saved language. Add an icon image to the workspace and set its file URL and MIME type in the Vite config's `icon` option. The build embeds it as a Base64 `@icon`.
3. Import shared components from [`packages/ui`](packages/ui). Use the shared theme and put the compiled CSS in the script's Shadow DOM. The neutral palette, borders, and compact spacing draw on [Refero Styles](https://styles.refero.design/style/f24daf3a-d43f-4dec-85a9-8ac1d5148a03).
4. For an end-user script, add the workspace dependency to [All in One](scripts/all-in-one/package.json) and register its scope and entry in [`features.ts`](scripts/all-in-one/src/features.ts). Check the matching URLs, frames, startup timing, and grants in both builds.
5. Add `dev:<script-id>` to the root `package.json` and both README files. Run `pnpm install` to update the workspace lockfile and run `pnpm check`. Add the download link when the script is ready to publish.

Add a shadcn/ui component to the shared package with `pnpm dlx shadcn@4.23.1 add <component> --cwd packages/ui`. For components that use portals, pass the script's Shadow DOM mount container. Any styles added by the component belong in the shared theme.

## Release

Set every script's package version with one command.

```sh
pnpm release:version 1.0.1
```

Write `docs/releases/<version>.md` with English first and Simplified Chinese second. List user-facing changes by script. Commit the notes with the version changes. Once the commit is on `main` and `pnpm check` passes, tag the commit and push the tag.

```sh
git tag -a v1.0.1 -m "Release v1.0.1"
git push origin v1.0.1
```

GitHub Actions checks that every script's package version matches the tag and uses the non-empty notes file as the Release body. Each Release includes all `.user.js` and `.meta.js` pairs. Tampermonkey checks `@version` at each installed script's `.meta.js` URL and downloads the newer `.user.js` when an update is available. Check first installation from the GitHub download URL and check the update path once a newer version is available.

## License

[MIT](LICENSE)
