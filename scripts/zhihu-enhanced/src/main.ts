import { GM_addStyle, monkeyWindow } from "$"
import pageCss from "./page.css?raw"
import { getPageKind } from "./routes"

const root = document.documentElement

function updatePage() {
  const kind = getPageKind(new URL(location.href))
  const supported = kind !== "other"

  if (supported) {
    root.dataset.zhihuEnhancedPage = kind
  } else {
    delete root.dataset.zhihuEnhancedPage
  }
  root.toggleAttribute("data-zhihu-enhanced-layout", supported)
}

GM_addStyle(pageCss)
updatePage()
monkeyWindow.addEventListener("urlchange", updatePage)
