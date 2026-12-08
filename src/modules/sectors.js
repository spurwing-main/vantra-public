/* Sectors: open a panel on click, Enter or Space at once, or after the pointer rests on it for 200ms
   (a pointer passing over on its way elsewhere opens nothing). Arrow keys move between panels.
   [data-sectors] on the list, [data-sector] on each panel, with [data-sector-toggle] and [data-sector-content]. */
import { setup } from "./setup.js";

const KEYS = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

export function initSectors(root = document) {
  for (const list of root.querySelectorAll("[data-sectors]")) {
    const panels = [...list.querySelectorAll("[data-sector]")];
    if (panels.length) setup("sectors", list, ({ signal, keep }) => start(list, panels, signal, keep));
  }
}

function start(list, panels, signal, keep) {
  const wide = matchMedia("(min-width: 768px)");
  const fine = matchMedia("(hover: hover) and (pointer: fine)");
  const toggleOf = (panel) => panel.querySelector("[data-sector-toggle]");
  const isOpen = (panel) => panel.getAttribute("data-open") === "true";
  let timer;
  let moved = false;

  // The open panel takes the list's width less the closed panels and the gaps.
  const size = () => {
    const closed = panels.length > 1 ? panels.find((panel) => !isOpen(panel)) : null;
    const closedWidth = closed ? parseFloat(getComputedStyle(closed).flexBasis) || closed.getBoundingClientRect().width : 0;
    const gap = parseFloat(getComputedStyle(list).columnGap) || 0;
    const openWidth = Math.max(list.clientWidth - (panels.length - 1) * (closedWidth + gap), closedWidth);
    list.style.setProperty("--open-w", `${openWidth}px`);
  };

  const open = (target) => {
    for (const panel of panels) {
      const on = panel === target;
      const toggle = toggleOf(panel);
      const content = panel.querySelector("[data-sector-content]");
      panel.setAttribute("data-open", String(on));
      if (toggle) {
        toggle.setAttribute("aria-expanded", String(on));
        toggle.tabIndex = on ? -1 : 0;
      }
      if (content) content.inert = !on;
    }
  };

  panels.forEach((panel, index) => {
    const toggle = toggleOf(panel);
    if (toggle) {
      toggle.addEventListener("click", () => {
        clearTimeout(timer);
        open(panel);
        panel.querySelector("[data-sector-content] a")?.focus({ preventScroll: true });
      }, { signal });
      // Arrow keys move focus to the next closed panel in that direction.
      toggle.addEventListener("keydown", (event) => {
        const step = KEYS[event.key];
        if (!step) return;
        event.preventDefault();
        for (let j = 1; j < panels.length; j++) {
          const next = panels[(index + step * j + panels.length * j) % panels.length];
          if (!isOpen(next)) {
            toggleOf(next)?.focus();
            break;
          }
        }
      }, { signal });
    }
    panel.addEventListener("pointermove", () => { moved = true; }, { signal });
    panel.addEventListener("pointerenter", (event) => {
      if (event.pointerType !== "mouse" || !fine.matches || !wide.matches) return;
      clearTimeout(timer);
      timer = setTimeout(() => { if (moved) open(panel); }, 200);
    }, { signal });
    panel.addEventListener("pointerleave", () => {
      clearTimeout(timer);
      moved = false;
    }, { signal });
  });

  open(panels[0]);
  size();
  keep(new ResizeObserver(size)).observe(list);
  list.setAttribute("data-sectors-ready", "");
  keep(() => {
    clearTimeout(timer);
    list.removeAttribute("data-sectors-ready");
  });
}
