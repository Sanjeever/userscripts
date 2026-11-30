import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"

const scriptsDirectory = resolve(import.meta.dirname, "../../../scripts")
const releaseAssets = "https://github.com/Sanjeever/userscripts/releases/latest/download"
const workspaces = readdirSync(scriptsDirectory, { withFileTypes: true }).filter((entry) =>
  entry.isDirectory(),
)

assert.ok(workspaces.length, "Expected at least one userscript workspace.")

for (const { name: id } of workspaces) {
  const workspace = join(scriptsDirectory, id)
  const { version }: { version?: unknown } = JSON.parse(
    readFileSync(join(workspace, "package.json"), "utf8"),
  )
  assert.ok(typeof version === "string" && version, `${id}: expected a package version.`)

  const userAsset = `${id}.user.js`
  const metaAsset = `${id}.meta.js`
  const expectedMetadata = {
    version,
    updateURL: `${releaseAssets}/${metaAsset}`,
    downloadURL: `${releaseAssets}/${userAsset}`,
  }

  for (const asset of [userAsset, metaAsset]) {
    const source = readFileSync(join(workspace, "dist", asset), "utf8")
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
