// Nav: dropdowns and the phone menu (below 992px). The script only sets state:
// data-menu-open on .nav, data-open on each group, aria-expanded on each button.
// The look and movement are in the misc CSS. The Edit nav page lays everything open instead.
const desktop = () => matchMedia("(min-width: 992px)").matches;
const mouse = () => desktop() && matchMedia("(hover: hover) and (pointer: fine)").matches;
const focusables = (root) =>
  [...root.querySelectorAll('a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])')].filter(
    (el) => !el.closest("[inert]") && el.getClientRects().length,
  );

export function initNav(root = document) {
for (const nav of root.querySelectorAll("[data-nav]:not([data-nav-ready])")) {
  if (document.querySelector("[data-nav-edit]")) break;
  const menu = nav.querySelector("[data-nav-menu]");
  const toggle = nav.querySelector("[data-nav-toggle]");
  const groups = [...nav.querySelectorAll("[data-nav-group]")];
  const triggerOf = (group) => group.querySelector("[data-nav-trigger]");
  const panelOf = (group) => group.querySelector("[data-nav-panel]");
  let openGroup = null;
  let timer;

  groups.forEach((group, index) => {
    const panel = panelOf(group);
    panel.id ||= `nav-panel-${index + 1}`;
    triggerOf(group).setAttribute("aria-controls", panel.id);
  });

  const showGroup = (target) => {
    // The list grows from under its button.
    if (target && target !== openGroup) {
      const list = panelOf(target).firstElementChild;
      const t = triggerOf(target).getBoundingClientRect();
      if (list) list.style.setProperty("--nav-origin-x", `${t.left + t.width / 2 - list.getBoundingClientRect().left}px`);
    }
    openGroup = target;
    for (const group of groups) {
      group.dataset.open = String(group === target);
      triggerOf(group).setAttribute("aria-expanded", String(group === target));
    }
  };

  for (const group of groups) {
    const trigger = triggerOf(group);
    const panel = panelOf(group);

    // With a mouse on desktop, hovering opens a group after a short pause; leaving closes it after
    // 120ms, so crossing the gap between the button and the list never closes and reopens it.
    group.addEventListener("mouseenter", () => {
      if (!mouse()) return;
      clearTimeout(timer);
      timer = setTimeout(() => showGroup(group), openGroup ? 0 : 80);
    });
    group.addEventListener("mouseleave", () => {
      if (!mouse()) return;
      clearTimeout(timer);
      timer = setTimeout(() => showGroup(null), 120);
    });

    // Enter, Space or a tap toggles; a mouse click keeps a hovered group open.
    trigger.addEventListener("click", (event) => {
      clearTimeout(timer);
      const keyboard = event.detail === 0;
      showGroup(openGroup === group && (keyboard || !mouse()) ? null : group);
    });

    trigger.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown") return;
      event.preventDefault();
      showGroup(group);
      requestAnimationFrame(() => focusables(panel)[0]?.focus());
    });

    panel.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowDown" && event.key !== "ArrowUp") return;
      event.preventDefault();
      const items = focusables(panel);
      const at = items.indexOf(document.activeElement);
      const next = event.key === "ArrowDown" ? (items[at + 1] ?? items[0]) : (items[at - 1] ?? items.at(-1));
      next?.focus();
    });
  }

  // Phone menu: focus moves into it, stays in the nav while it is open and returns to the
  // button when it closes. The page behind does not scroll (CSS on data-menu-open).
  const menuOpen = () => nav.dataset.menuOpen === "true";
  const setMenu = (open, returnFocus = true) => {
    const wasOpen = menuOpen();
    nav.dataset.menuOpen = String(open);
    toggle.setAttribute("aria-expanded", String(open));
    // Brief us stays in the bar on phones; only the list (the menu's first part) closes.
    menu.firstElementChild.inert = !desktop() && !open;
    if (open) {
      // As drawn, the phone menu opens with the Sectors list showing.
      if (groups[0]) showGroup(groups[0]);
      requestAnimationFrame(() => focusables(menu)[0]?.focus());
    }
    else {
      showGroup(null);
      if (wasOpen && returnFocus) toggle.focus();
    }
  };

  toggle.setAttribute("aria-controls", menu.id);
  showGroup(null);
  setMenu(false, false);

  toggle.addEventListener("click", () => setMenu(!menuOpen()));

  menu.addEventListener("click", (event) => {
    if (menuOpen() && event.target.closest("a[href]")) setMenu(false, false);
  });

  nav.addEventListener("keydown", (event) => {
    if (event.key !== "Tab" || !menuOpen()) return;
    const items = focusables(nav);
    const edge = event.shiftKey ? items[0] : items.at(-1);
    if (document.activeElement !== edge) return;
    event.preventDefault();
    (event.shiftKey ? items.at(-1) : items[0]).focus();
  });

  // Escape closes an open dropdown first, then the phone menu.
  document.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;
    // On phones the menu opens with Sectors showing, so Escape closes the whole menu.
    if (menuOpen() && !desktop()) setMenu(false);
    else if (openGroup) {
      const group = openGroup;
      const hadFocus = group.contains(document.activeElement);
      showGroup(null);
      if (hadFocus) triggerOf(group).focus();
    } else if (menuOpen()) setMenu(false);
  });

  nav.addEventListener("focusout", () =>
    setTimeout(() => {
      if (desktop() && !nav.contains(document.activeElement)) showGroup(null);
    }),
  );

  document.addEventListener("click", (event) => {
    if (desktop() && !nav.contains(event.target)) showGroup(null);
  });

  matchMedia("(min-width: 992px)").addEventListener("change", () => setMenu(false, false));

  // Once the page leaves the top, the bar turns solid (CSS on data-scrolled in the nav-style embed).
  const setScrolled = () => nav.toggleAttribute("data-scrolled", scrollY > 8);
  addEventListener("scroll", setScrolled, { passive: true });
  setScrolled();
  // Browsers restore the scroll position around load: match it before the bar may animate.
  const settle = () => {
    setScrolled();
    requestAnimationFrame(() => requestAnimationFrame(() => nav.setAttribute("data-nav-settled", "")));
  };
  if (document.readyState === "complete") settle();
  else addEventListener("load", settle, { once: true });

  nav.setAttribute("data-nav-ready", "");
}
}
