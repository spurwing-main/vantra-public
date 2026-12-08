/* In view: [data-in-view-watch] elements get data-in-view while on screen, so CSS can run
   slow ambient animations only when they can be seen. */
import { inView } from "motion";
import { setup } from "./setup.js";

const SELECTOR = "[data-in-view-watch]";

export function initInView(root = document) {
  for (const el of root.querySelectorAll(SELECTOR)) {
    setup("inView", el, ({ keep }) => {
      el.setAttribute("data-in-view-init", "");
      keep(inView(el, () => {
        el.setAttribute("data-in-view", "");
        return () => el.removeAttribute("data-in-view");
      }));
      keep(() => el.removeAttribute("data-in-view-init"));
    });
  }
}
