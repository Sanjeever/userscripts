import { features } from "./features"
import { matchesPage } from "./matches"

const url = new URL(location.href)
const topFrame = window.self === window.top
for (const { scope, load } of features) {
  if (!topFrame && !scope.allFrames) continue
  if (!scope.match.some((pattern) => matchesPage(pattern, url))) continue
  if (scope.runAt === "document-start" || document.readyState !== "loading") {
    void load()
  } else {
    document.addEventListener("DOMContentLoaded", () => void load(), { once: true })
  }
}
