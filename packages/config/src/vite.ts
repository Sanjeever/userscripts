import { readFileSync } from "node:fs"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import monkey, { type MonkeyUserScript } from "vite-plugin-monkey"

const repository = "https://github.com/Sanjeever/userscripts"
const releaseAssets = `${repository}/releases/latest/download`
const licenseAsset = "bundle-licenses.md"

export interface ScriptScope {
  match: string[]
  connect?: string[]
  grant?: Extract<MonkeyUserScript["grant"], unknown[]>
  runAt?: MonkeyUserScript["run-at"]
  allFrames?: boolean
}

interface ScriptConfig extends ScriptScope {
  id: string
  version: string
  author?: string
  name: { en: string; "zh-CN": string }
  description: { en: string; "zh-CN": string }
  icon: { file: URL; type: `image/${string}` }
  entry?: string
  ui?: boolean
}

export function defineUserscript(script: ScriptConfig) {
  const fileName = `${script.id}.user.js`
  const metaFileName = `${script.id}.meta.js`
  const icon = `data:${script.icon.type};base64,${readFileSync(script.icon.file).toString("base64")}`

  return defineConfig(({ command }) => ({
    define: { __USERSCRIPT_ID__: JSON.stringify(script.id) },
    build: {
      rolldownOptions: { output: { codeSplitting: false } },
      license: { fileName: licenseAsset },
      minify: true,
    },
    plugins: [
      script.ui !== false && [react(), tailwindcss()],
      monkey({
        entry: script.entry ?? "src/main.tsx",
        server: { open: false },
        userscript: {
          name: { "": script.name.en, "zh-CN": script.name["zh-CN"] },
          description: {
            "": script.description.en,
            "zh-CN": script.description["zh-CN"],
          },
          namespace: repository,
          version: script.version,
          author: script.author ?? "Sanjeever",
          license: "MIT",
          icon,
          homepageURL: repository,
          supportURL: `${repository}/issues`,
          match: script.match,
          connect: script.connect,
          grant: script.grant,
          "run-at": script.runAt ?? "document-idle",
          noframes: !script.allFrames,
          ...(command === "build" && {
            updateURL: `${releaseAssets}/${metaFileName}`,
            downloadURL: `${releaseAssets}/${fileName}`,
          }),
        },
        build: { fileName, metaFileName },
      }),
      {
        name: "userscripts:license-notices",
        apply: "build",
        generateBundle: {
          order: "post",
          handler(_, bundle) {
            const userscript = Object.values(bundle).find((file) => file.fileName === fileName)
            const licenses = bundle[licenseAsset]

            if (!userscript || licenses?.type !== "asset") {
              this.error("Expected a userscript bundle and its dependency license notices.")
            }

            const projectLicense = readFileSync(
              new URL("../../../LICENSE", import.meta.url),
              "utf8",
            )
            const notices = `${projectLicense.trim()}\n\n${licenses.source}`.replaceAll("*/", "* /")
            const comment = `\n/*!\n${notices}\n*/\n`

            if (userscript.type === "chunk") {
              userscript.code += comment
            } else {
              userscript.source = `${userscript.source}${comment}`
            }

            delete bundle[licenseAsset]
          },
        },
      },
    ],
  }))
}
