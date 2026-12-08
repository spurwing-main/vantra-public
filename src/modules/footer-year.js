// Footer: [data-year] shows the current year; the year typed in the Designer stays without the script.
import { setup } from "./setup.js";

export function initFooterYear(root = document) {
  for (const el of root.querySelectorAll("[data-year]")) {
    setup("year", el, () => { el.textContent = String(new Date().getFullYear()); });
  }
}
