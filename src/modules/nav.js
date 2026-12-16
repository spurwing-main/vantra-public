// Nav: dropdowns and the phone menu (below 992px). The script only sets state:
// data-menu-open on .nav (data-vantra-menu-open on <html> while open), data-open on each group, aria-expanded on each button.
// Each nav starts once (setup.js). The look and movement are in the misc CSS. The Edit nav page lays everything open instead.
import { setup } from "./setup.js";

const desktop = () => matchMedia("(min-width: 992px)").matches;
const mouse = () => desktop() && matchMedia("(hover: hover) and (pointer: fine)").matches;
const focusables = (root) =>
  [...root.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
    (el) => !el.closest("[inert]") && el.getClientRects().length,
  );

export function initNav(root = document) {
  if (document.querySelector("[data-nav-edit]")) return;
  for (const nav of root.querySelectorAll("[data-nav]")) setup("nav", nav, ({ signal, keep }) => start(nav, signal, keep));
}

function start(nav, signal, keep) {
  const menu = nav.querySelector("[data-nav-menu]");
  const toggle = nav.querySelector("[data-nav-toggle]");
  const groups = [...nav.querySelectorAll("[data-nav-group]")];
  const triggerOf = (group) => group.querySelector("[data-nav-trigger]");
  const panelOf = (group) => group.querySelector("[data-nav-panel]");
  let openGroup = null;
  let timer;

  // The skip link moves focus to the main content: Webflow's own handling of a same-page link only scrolls, so the
  // next Tab went back to the logo.
  const skip = nav.querySelector('a[href="#main"]');
  const main = document.getElementById("main");
  if (skip && main) skip.addEventListener("click", () => main.focus({ preventScroll: true }), { signal });

  groups.forEach((group, index) => {
    const panel = panelOf(group);
    panel.id ||= `nav-panel-${index + 1}`;
    triggerOf(group).setAttribute("aria-controls", panel.id);
  });

  const showGroup = (target) => {
    openGroup = target;
    for (const group of groups) {
      group.dataset.open = String(group === target);
      triggerOf(group).setAttribute("aria-expanded", String(group === target));
    }
  };

  for (const group of groups) {
    const trigger = triggerOf(group);
    const panel = panelOf(group);

    // With a mouse on desktop, hovering opens a group after a 150ms rest (300ms felt slow, William's QA 16 Dec; at
    // 80ms a pointer passing over the bar flashed it open); leaving closes it after 120ms, so crossing the gap between
    // the button and the list never closes and reopens it.
    group.addEventListener("mouseenter", () => {
      if (!mouse()) return;
      clearTimeout(timer);
      timer = setTimeout(() => showGroup(group), openGroup ? 0 : 150);
    }, { signal });
    group.addEventListener("mouseleave", () => {
      if (!mouse()) return;
      clearTimeout(timer);
      timer = setTimeout(() => showGroup(null), 120);
    }, { signal });

    // Enter, Space or a tap toggles; a mouse click keeps a hovered group open.
    trigger.addEventListener("click", (event) => {
      clearTimeout(timer);
      const keyboard = event.detail === 0;
      showGroup(openGroup === group && (keyboard || !mouse()) ? null : group);
    }, { signal });

    trigger.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      showGroup(group);
      requestAnimationFrame(() => {
        if (!signal.aborted && openGroup === group) focusables(panel)[0]?.focus();
      });
    }, { signal });

    panel.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      const items = focusables(panel);
      const at = items.indexOf(document.activeElement);
      const next = event.key === "ArrowDown" ? (items[at + 1] ?? items[0]) : (items[at - 1] ?? items.at(-1));
      next?.focus();
    }, { signal });
  }

  // Phone menu: focus moves into it, stays in the nav while it is open and returns to the
  // button when it closes. The page behind does not scroll (CSS on html[data-vantra-menu-open]).
  const menuOpen = () => nav.dataset.menuOpen === "true";
  const setMenu = (open, returnFocus = true) => {
    const wasOpen = menuOpen();
    nav.dataset.menuOpen = String(open);
    // Also on <html>, for the CSS that stops the page behind from scrolling: keyed on the nav (html:has()) it
    // restyled the whole page on every open and close. Not data-menu-open: rules with :not([data-menu-open]) would
    // restyle everything under whatever carries that name. Not data-nav-menu-open either: Webflow's own navbar CSS
    // centres the text and greys the background of anything carrying it (Tim's QA, 16 December).
    document.documentElement.toggleAttribute("data-vantra-menu-open", open);
    toggle.setAttribute("aria-expanded", String(open));
    // Brief us stays in the bar on phones; only the list (the menu's first part) closes.
    menu.firstElementChild.inert = !desktop() && !open;
    if (open) {
      // The phone menu opens with the Sectors list closed; Sectors opens it (Paul and Tim, 14 Dec).
      requestAnimationFrame(() => { if (!signal.aborted && menuOpen()) focusables(menu)[0]?.focus(); });
    }
    else {
      showGroup(null);
      if (wasOpen && returnFocus) toggle.focus();
    }
  };

  toggle.setAttribute("aria-controls", menu.id);
  showGroup(null);
  setMenu(false, false);

  toggle.addEventListener("click", () => setMenu(!menuOpen()), { signal });

  // A link within this page closes the menu. A link to another page leaves it as it is: the page change fades it
  // away with the page you leave (closing it first showed the page behind through the menu as it went). Back to a
  // page kept by the browser, the menu is closed.
  menu.addEventListener("click", (event) => {
    const link = event.target.closest("a[href]");
    if (!menuOpen() || !link) return;
    const to = new URL(link.href, location.href);
    if (to.origin === location.origin && to.pathname === location.pathname) setMenu(false, false);
  }, { signal });
  addEventListener("pageshow", (event) => { if (event.persisted && menuOpen()) setMenu(false, false); }, { signal });

  nav.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !menuOpen()) return;
    const items = focusables(nav);
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? items.at(-1) : items[0]).focus();
  }, { signal });

  // Escape closes an open dropdown first, then the phone menu.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    // On phones Escape closes the whole menu.
    if (menuOpen() && !desktop()) setMenu(false);
    else if (openGroup) {
      const group = openGroup;
      const hadFocus = group.contains(document.activeElement);
      showGroup(null);
      if (hadFocus) triggerOf(group).focus();
    } else if (menuOpen()) setMenu(false);
  }, { signal });

  nav.addEventListener("focusout", () =>
    setTimeout(() => {
      if (!signal.aborted && desktop() && !nav.contains(document.activeElement)) showGroup(null);
    }),
  { signal });

  document.addEventListener("click", (event) => {
    if (desktop() && !nav.contains(event.target)) showGroup(null);
  }, { signal });

  matchMedia("(min-width: 992px)").addEventListener("change", () => setMenu(false, false), { signal });

  // Once the page leaves the top, the bar turns solid (CSS on data-scrolled in the nav-style embed).
  const setScrolled = () => nav.toggleAttribute("data-scrolled", scrollY > 8);
  addEventListener("scroll", setScrolled, { passive: true, signal });
  setScrolled();
  // Browsers restore the scroll position around load: match it before the bar may animate.
  const settle = () => {
    setScrolled();
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (!signal.aborted) nav.setAttribute("data-nav-settled", "");
    }));
  };
  if (document.readyState === "complete") settle();
  else addEventListener("load", settle, { once: true, signal });

  nav.setAttribute("data-nav-ready", "");
  keep(() => {
    clearTimeout(timer);
    setMenu(false, false);
    // Once listeners are removed, return content to its non-interactive-script state.
    menu.firstElementChild.inert = false;
    nav.removeAttribute("data-nav-ready");
    nav.removeAttribute("data-nav-settled");
    nav.removeAttribute("data-scrolled");
  });
}
