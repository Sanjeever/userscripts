import { writeFileSync } from "node:fs"
import { readScriptWorkspaces } from "./script-workspaces.ts"

const [version, ...extraArgs] = process.argv.slice(2)
const stableVersion = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/
if (!version || extraArgs.length > 0 || !stableVersion.test(version)) {
  console.error("Usage: pnpm release:version <major.minor.patch>")
  process.exit(1)
}

const workspaces = readScriptWorkspaces()

for (const { manifestPath, manifest } of workspaces) {
  if (manifest.version !== version) {
    writeFileSync(manifestPath, `${JSON.stringify({ ...manifest, version }, null, 2)}\n`)
  }
}

console.log(`All ${workspaces.length} userscript workspaces are at version ${version}.`)
