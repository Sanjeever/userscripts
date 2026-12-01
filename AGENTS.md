# Repository instructions

[简体中文](AGENTS.zh-CN.md)

- Use English for code, comments, identifiers, and Conventional Commits messages.
- Use pnpm workspaces and share dependency versions through the workspace catalog.
- Put each installable script in `scripts/<script-id>` and give it a root `dev:<script-id>` command. Keep its package version, Vite entry, match patterns, grants, and translations in that workspace.
- Include each new end-user script in `scripts/all-in-one/src/features.ts` by reusing its workspace entry and execution scope. Keep development examples such as `starter-panel` separate. When changing match patterns, grants, frame support, or startup timing, verify both standalone and bundled behavior.
- Use `@userscripts/config/vite` for building scripts. Treat the script ID, default `@name`, `@namespace`, and asset filenames as stable after publication.
- Give every published script its own icon. Keep the source image in the script workspace and embed it as a Base64 image data URL in the `@icon` directive of both release assets.
- Provide English and Simplified Chinese for user-visible text, accessibility labels, menu commands, and userscript metadata. Use typed dictionaries from `@userscripts/core/i18n`. Keep paired English and Simplified Chinese Markdown files in sync.
- Use Refero Styles as a design reference and reuse the tokens and shadcn/ui components in `packages/ui`. Keep script styles and UI portals within the script's own Shadow DOM.
- Scope `@match` and GM grants to what each script uses. Store script-wide preferences through the Tampermonkey storage API and use Zustand for reactive state.
- Run `pnpm check` before opening a PR or tagging a release. Use `pnpm release:version <version>` to set every script's package version for a release.
- Before tagging `v<version>`, commit `docs/releases/<version>.md` alongside any script version changes. Write user-facing changes by script, with English first and Simplified Chinese second in the same file. GitHub Actions uses the tagged file as the Release body.
- Keep every published script's asset pair in each stable GitHub Release. See the [release procedure](README.md#release).
