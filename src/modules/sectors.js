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

  // Phones: opening a panel below the open one closes that one above it, which lifts the tapped panel by the
  // difference. If that would carry its name under the nav, the panel above closes at once and the page moves up by
  // the same amount in that frame, so the tapped panel stays exactly where it was and opens from there. (A smooth
  // scroll raced the 600ms fold: the panel dipped under the nav, dropped and climbed back.) The browser's own scroll
  // adjustment stays off on the list: following every frame of the fold shook on iPhone.
  const openKeepingPlace = (target) => {
    const current = panels.find(isOpen);
    if (wide.matches || !current || current === target || panels.indexOf(current) > panels.indexOf(target)) return open(target);
    const lift = current.getBoundingClientRect().height - target.getBoundingClientRect().height;
    const navBottom = document.querySelector("[data-nav]")?.getBoundingClientRect().bottom ?? 0;
    const room = parseFloat(getComputedStyle(list).rowGap) || 0;
    if (target.getBoundingClientRect().top - lift >= navBottom + room) return open(target);
    current.style.transition = "none";
    open(target);
    void current.offsetHeight;
    scrollBy({ top: -lift, behavior: "instant" });
    requestAnimationFrame(() => { current.style.transition = ""; });
  };

  panels.forEach((panel, index) => {
    const toggle = toggleOf(panel);
    if (toggle) {
      toggle.addEventListener("click", () => {
        clearTimeout(timer);
        openKeepingPlace(panel);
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
  // Crossing 768px eases the closed panels to their new width after the list has resized: measure again once they land.
  list.addEventListener("transitionend", (event) => { if (event.propertyName === "flex-basis") size(); }, { signal });
  list.setAttribute("data-sectors-ready", "");
  keep(() => {
    clearTimeout(timer);
    list.removeAttribute("data-sectors-ready");
  });
}
