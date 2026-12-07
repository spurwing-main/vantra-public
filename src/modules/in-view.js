/* In view: [data-in-view-watch] elements (and the Brief Us globe) get data-in-view while on screen, so CSS can run
   slow ambient animations only when they can be seen. */
import { inView } from "motion";

const SELECTOR = "[data-in-view-watch], .brief-us_globe";

export function initInView(root = document) {
  for (const el of root.querySelectorAll(SELECTOR)) {
    if (el.hasAttribute("data-in-view-init")) continue;
    el.setAttribute("data-in-view-init", "");
    inView(el, () => {
      el.setAttribute("data-in-view", "");
      return () => el.removeAttribute("data-in-view");
    });
  }
}
