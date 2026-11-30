# Userscripts

[简体中文](README.zh-CN.md)

A collection of personal Tampermonkey scripts. Each script installs and updates independently.

## Install

| Script | Target | Download |
| --- | --- | --- |
| [Show Password](scripts/show-password/README.md) | HTTPS pages | [`show-password.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/show-password.user.js) |
| Starter Panel | `example.com` | [`starter-panel.user.js`](https://github.com/Sanjeever/userscripts/releases/latest/download/starter-panel.user.js) |

Each download link becomes available when the script ships in a [GitHub Release](https://github.com/Sanjeever/userscripts/releases). Open the `.user.js` link with Tampermonkey enabled. If your browser saves the file, import it from the Tampermonkey dashboard.

## Develop

Use the Node.js version in [`.node-version`](.node-version) and the pnpm version in [`package.json`](package.json).

```sh
pnpm install
```

| Script | Development command |
| --- | --- |
| Show Password | `pnpm dev:show-password` |
| Starter Panel | `pnpm dev:starter-panel` |

Open the local address printed by Vite and follow its install link in Tampermonkey. Test Show Password on an HTTPS page with a password field. For Starter Panel, visit [Example Domain](https://example.com/) and open **Script settings**.

```sh
pnpm check
```

`pnpm check` runs Oxlint, an Oxfmt format check, TypeScript, Vitest, and release builds. It verifies the version and update URLs in each script's `.user.js` and `.meta.js` under `scripts/<script-id>/dist/`. Run `pnpm lint` for linting alone or `pnpm format` to apply Oxfmt to code and configuration.

## Add a script

1. Use [`scripts/starter-panel`](scripts/starter-panel) as a starting point. Give the script its own ID, package name, version, entry, match patterns, and grants.
2. Supply English and Simplified Chinese UI strings and metadata. English is the default and the fallback for an invalid saved language.
3. Import shared components from [`packages/ui`](packages/ui). Use the shared theme and put the compiled CSS in the script's Shadow DOM. The neutral palette, borders, and compact spacing draw on [Refero Styles](https://styles.refero.design/style/f24daf3a-d43f-4dec-85a9-8ac1d5148a03).
4. Add `dev:<script-id>` to the root `package.json` and both README files. Run `pnpm install` to update the workspace lockfile and run `pnpm check`. Add the download link when the script is ready to publish.

Add a shadcn/ui component to the shared package with `pnpm dlx shadcn@4.23.1 add <component> --cwd packages/ui`. For components that use portals, pass the script's Shadow DOM mount container. Any styles added by the component belong in the shared theme.

## Release

Increase the package version of each script that changed at runtime, including changes from shared packages. Write `docs/releases/<version>.md` for the repository tag, with English first and Simplified Chinese second. List user-facing changes by script and include each script's version. Commit the notes with the version changes. Once the commit is on `main` and `pnpm check` passes, tag the commit and push the tag.

```sh
git tag -a v1.0.0 -m "Release v1.0.0"
git push origin v1.0.0
```

GitHub Actions requires a non-empty notes file in the tagged commit and uses it as the Release body. Every `.user.js` and `.meta.js` pair is included to keep download links available. The repository tag identifies the set of assets. Tampermonkey checks each script's own `@version` via its `.meta.js` URL and downloads a new `.user.js` when an update is available. Check first installation from the GitHub download URL and check the update path once a newer script version is available.

## License

[MIT](LICENSE)
