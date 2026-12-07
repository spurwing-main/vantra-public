// Footer: [data-year] shows the current year; the year typed in the Designer stays without the script.
export function initFooterYear(root = document) {
  for (const el of root.querySelectorAll("[data-year]")) el.textContent = String(new Date().getFullYear());
}
