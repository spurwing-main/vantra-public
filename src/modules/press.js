/* Press: buttons and nav pills give a little (to 97%) under a pointer or Enter/Space and spring back.
   The size is the --press custom property, read by CSS (misc embed: scale: var(--press, 1)), so it never
   fights a hover transform. Reduced motion: nothing moves. */
import { animate } from "motion";

const SELECTOR = ".button, .nav_link, .nav_trigger, .nav_toggle";
const SPRING = { type: "spring", stiffness: 700, damping: 32, mass: 0.6 };

export function initPress(root = document) {
  if (root.documentElement?.hasAttribute("data-press-init") || document.documentElement.hasAttribute("data-press-init")) return;
  document.documentElement.setAttribute("data-press-init", "");
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const to = (el, value) => {
    if (still.matches) return;
    animate(el, { "--press": value }, SPRING);
  };
  const target = (event) => event.target.closest?.(SELECTOR);
  let held = null;
  const release = () => {
    if (held) to(held, 1);
    held = null;
  };
  root.addEventListener("pointerdown", (event) => {
    const el = target(event);
    if (!el || event.button !== 0) return;
    held = el;
    to(el, 0.97);
  });
  for (const type of ["pointerup", "pointercancel", "dragstart"]) root.addEventListener(type, release);
  root.addEventListener("pointerout", (event) => {
    if (held && !held.contains(event.relatedTarget)) release();
  });
  root.addEventListener("keydown", (event) => {
    if ((event.key !== "Enter" && event.key !== " ") || event.repeat) return;
    const el = target(event);
    if (!el) return;
    held = el;
    to(el, 0.97);
    // Enter acts on keydown, so let go straight after; Space waits for its keyup.
    if (event.key === "Enter") setTimeout(release, 90);
  });
  root.addEventListener("keyup", (event) => {
    if (event.key === " ") release();
  });
}
