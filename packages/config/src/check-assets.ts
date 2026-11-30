import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { readScriptWorkspaces } from "./script-workspaces.ts"

const releaseAssets = "https://github.com/Sanjeever/userscripts/releases/latest/download"
const releaseTag = process.env.USERSCRIPTS_RELEASE_TAG
const workspaces = readScriptWorkspaces()

for (const {
  id,
  directory,
  manifest: { version },
} of workspaces) {
  if (releaseTag) {
    assert.equal(`v${version}`, releaseTag, `${id}: package version must match ${releaseTag}.`)
  }

  const userAsset = `${id}.user.js`
  const metaAsset = `${id}.meta.js`
  const expectedMetadata = {
    version,
    updateURL: `${releaseAssets}/${metaAsset}`,
    downloadURL: `${releaseAssets}/${userAsset}`,
  }

  for (const asset of [userAsset, metaAsset]) {
    const source = readFileSync(join(directory, "dist", asset), "utf8")
    const header = /^\/\/ ==UserScript==\r?\n([\s\S]*?)\r?\n\/\/ ==\/UserScript==(?=\r?\n|$)/.exec(
      source,
    )?.[1]
    assert.ok(header, `${asset}: expected a userscript metadata header.`)

    for (const [field, expected] of Object.entries(expectedMetadata)) {
      const directive = new RegExp(`^//[ \\t]+@${field}[ \\t]+([^\\r\\n]*)`, "gm")
      const values: (string | undefined)[] = Array.from(header.matchAll(directive), ([, value]) =>
        value?.trim(),
      )
      assert.deepEqual(values, [expected], `${asset}: expected exactly one @${field} ${expected}`)
    }
  }
}

console.log(`Verified metadata for ${workspaces.length} userscript asset pairs.`)
