import assert from "node:assert/strict"
import { readFileSync } from "node:fs"
import { join } from "node:path"
import { readScriptWorkspaces } from "./script-workspaces.ts"

const releaseAssets = "https://github.com/Sanjeever/userscripts/releases/latest/download"
const releaseTag = process.env.USERSCRIPTS_RELEASE_TAG
const workspaces = readScriptWorkspaces()

function readMetadata(header: string, field: string) {
  const directive = new RegExp(`^//[ \\t]+@${field}(?:[ \\t]+([^\\r\\n]*))?$`, "gm")
  return Array.from(header.matchAll(directive), ([, value]) => value?.trim())
}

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

  const [userIcon, metaIcon] = [userAsset, metaAsset].map((asset) => {
    const source = readFileSync(join(directory, "dist", asset), "utf8")
    const header = /^\/\/ ==UserScript==\r?\n([\s\S]*?)\r?\n\/\/ ==\/UserScript==(?=\r?\n|$)/.exec(
      source,
    )?.[1]
    assert.ok(header, `${asset}: expected a userscript metadata header.`)

    for (const [field, expected] of Object.entries(expectedMetadata)) {
      const values = readMetadata(header, field)
      assert.deepEqual(values, [expected], `${asset}: expected exactly one @${field} ${expected}`)
    }

    const [icon, ...duplicateIcons] = readMetadata(header, "icon")
    assert.ok(icon && duplicateIcons.length === 0, `${asset}: expected exactly one @icon.`)
    const payload = /^data:image\/[a-z0-9][a-z0-9.+-]*;base64,([a-z0-9+/]+=*)$/i.exec(icon)?.[1]
    assert.ok(
      payload && Buffer.from(payload, "base64").toString("base64") === payload,
      `${asset}: expected @icon to be a Base64 image data URL.`,
    )
    return icon
  })

  assert.ok(userIcon === metaIcon, `${id}: the @icon must match in both release assets.`)
}

console.log(`Verified metadata for ${workspaces.length} userscript asset pairs.`)
