# Repository instructions

[简体中文](AGENTS.zh-CN.md)

- Use English for code, comments, identifiers, and Conventional Commits messages.
- Use pnpm workspaces and share dependency versions through the workspace catalog.
- Put each installable script in `scripts/<script-id>`. Keep its package version, Vite entry, match patterns, grants, and translations in that workspace.
- Use `@userscripts/config/vite` for building scripts. Treat the script ID, default `@name`, `@namespace`, and asset filenames as stable after publication.
- Provide English and Simplified Chinese for user-visible text, accessibility labels, menu commands, and userscript metadata. Use typed dictionaries from `@userscripts/core/i18n`. Keep paired English and Simplified Chinese Markdown files in sync.
- Use Refero Styles as a design reference and reuse the tokens and shadcn/ui components in `packages/ui`. Keep script styles and UI portals within the script's own Shadow DOM.
- Scope `@match` and GM grants to what each script uses. Store script-wide preferences through the Tampermonkey storage API and use Zustand for reactive state.
- Run `pnpm check` before opening a PR or tagging a release. Increase the package version of every released script with a runtime change, including changes inherited from shared packages.
- Keep every published script's asset pair in each stable GitHub Release. See the [release procedure](README.md#release).
