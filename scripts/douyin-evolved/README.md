# Douyin Evolved

[简体中文](README.zh-CN.md) · [All scripts](../../README.md)

Watch videos on [Douyin](https://www.douyin.com/) at the highest available quality, hold the left mouse button for temporary speed-up, and choose which controls to show in the feed and [live rooms](https://live.douyin.com/).

## Install one copy

With [Tampermonkey](https://www.tampermonkey.net/) enabled, install [Douyin Evolved](https://github.com/Sanjeever/userscripts/releases/latest/download/douyin-evolved.user.js) for Douyin alone or [All in One](https://github.com/Sanjeever/userscripts/releases/latest/download/all-in-one.user.js) for the full collection. [@zebulmace](https://github.com/zebulmace) contributed [both the standalone script and its All in One integration](https://github.com/Sanjeever/userscripts/pull/1).

To build locally, run these commands from the repository root with the project's versions of [Node.js](../../.node-version) and [pnpm](../../package.json).

```sh
pnpm install --frozen-lockfile
pnpm --filter @userscripts/douyin-evolved build
```

Import `scripts/douyin-evolved/dist/douyin-evolved.user.js` in the Tampermonkey dashboard. The companion `.meta.js` is for update checks. See the [build guide](../../README.md#build-installable-scripts) for All in One. To work on the source, run `pnpm dev:douyin-evolved` and follow the install link at the local address printed by Vite.

**Switching versions?** Disable any previous copy, including the original standalone script or a development copy, and reload open Douyin tabs. The original script, this repository's standalone build, and All in One store preferences separately. Check your settings after switching. Future updates follow this repository's release versions.

## First run

Open **Douyin Evolved settings** at the bottom of the sidebar or in the Tampermonkey menu. The language selector at the top offers English (default) and 简体中文. Changes save automatically. Press `Esc` to close the panel.

| Feature | Default | How it works |
| --- | --- | --- |
| Video quality | Highest available | Each new video uses the highest selectable quality once Douyin loads its menu. Locked, paid, and sign-in-only options are skipped. You can change the current video manually. Higher quality may use more data. |
| Hold to speed up | 2× | Hold the left mouse button on the video for about 0.4 seconds. Release to restore the previous speed and pause state. Choose 1.5×, 2×, 2.5×, 3×, 4×, or off. Live streams, player controls, and comments ignore this gesture. |
| Feed ad filtering | On | The script filters marked ads from recommendations and tries to skip videos with visible ad badges. A shopping link alone does not count as an ad. |
| Sidebar | Expanded, styling on | Use the header button or press `Alt` + `\` to collapse or expand. The shortcut is inactive while typing. |
| Page controls | Shopping cart hidden | Choose individual navigation links, footer tools, header actions, comment tabs, and video labels. Hiding the right-side arrows leaves mouse wheel and keyboard navigation available. |
| Quick block | Off | Enable it to add **Block** next to the follow button in **TA的作品** (the creator's videos). |

## Live rooms

Open **Live settings** from the sliders beside **…** in the host's information bar or from the Tampermonkey menu. Four controls start on. You can hide rankings and events, gift pop-ups, the bottom gift bar, and gift messages in chat independently. Filtering gift messages keeps regular chat and viewer information visible. On-screen comments and full-screen gift effects are unaffected.

The main site and live site share your preferences within the same installation. Exit full screen to use the sidebar button again.

## Blocking a creator

**Confirming a block changes the blocklist of the signed-in Douyin account.** Open **TA的作品** on the main site, click **Block**, and check the name in the dialog. Press `Esc` or cancel to close it without sending a request. The button is disabled for creators you follow.

After confirmation, the script checks the creator's identity and follow status through Douyin. If either check is inconclusive, it cancels the block. If the block succeeds and the same video is still active, the script uses the player's next button when available. If the result is uncertain, check your Douyin blocklist before trying again. The script never retries the request automatically.

## Scope and permissions

The Douyin feature runs at `document-start` in top-level HTTPS pages on `www.douyin.com` and `live.douyin.com`. It uses Tampermonkey to save settings, add menu commands, apply page styles, and detect in-page navigation. It accesses the page through `unsafeWindow` to filter feed responses and use Douyin's own service or same-origin requests for confirmed blocks.

## Verification and troubleshooting

Hold and release on a video, toggle the sidebar twice, then change a display option and reload to check that it was saved. To restore the original page, disable the script and reload.

- **Missing controls.** Check that Tampermonkey can run on the current site and reload. On search pages, in video detail overlays, and in full screen, the sidebar button can be hidden. Use the Tampermonkey menu for settings.
- **Quality starts on automatic.** Wait for the player's quality menu to load. If there is no recognizable unlocked option, Douyin keeps its selection.
- **An ad still appears.** Only recommendations marked with `is_ads` equal to `true` or `1` are removed from the feed response. For an all-ad batch or an unreadable response, the script falls back to visible ad badges. An ad may appear briefly or remain if the player has no next button.
