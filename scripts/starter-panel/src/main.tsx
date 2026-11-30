import { mountUserscript } from "@userscripts/core/mount"
import { createRoot } from "react-dom/client"
import { SettingsPanel } from "./settings-panel"
import stylesheet from "./styles.css?style"

const mount = mountUserscript("starter-panel", stylesheet)

if (mount) {
  createRoot(mount).render(<SettingsPanel />)
}
