import assert from "node:assert/strict"
import { readdirSync, readFileSync } from "node:fs"
import { join, resolve } from "node:path"

const scriptsDirectory = resolve(import.meta.dirname, "../../../scripts")

export function readScriptWorkspaces() {
  const workspaces = readdirSync(scriptsDirectory, { withFileTypes: true }).filter((entry) =>
    entry.isDirectory(),
  )
  assert.ok(workspaces.length, "Expected at least one userscript workspace.")

  return workspaces.map(({ name: id }) => {
    const directory = join(scriptsDirectory, id)
    const manifestPath = join(directory, "package.json")
    const manifest: Record<string, unknown> = JSON.parse(readFileSync(manifestPath, "utf8"))
    const { version } = manifest
    assert.ok(typeof version === "string" && version, `${id}: expected a package version.`)

    return { id, directory, manifestPath, manifest: { ...manifest, version } }
  })
}
