import { GM_addStyle } from "$"
import pageStyles from "./page.css?inline"

if (document.querySelector("#content_views")) {
  GM_addStyle(pageStyles)
}
