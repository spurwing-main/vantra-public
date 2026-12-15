// Each module, in start order. Small ones load with the bundle; the rest load only when their
// hook is on the page, so a page without them never downloads them.
import { initNav } from "./nav.js";
import { initFooterYear } from "./footer-year.js";
import { initHeroVideo } from "./hero-video.js";
import { initCoverImages } from "./cover-images.js";
import { initContactLinks } from "./contact-links.js";
import { initTeamLabels } from "./team-labels.js";
// Every page reveals, so the reveal and Motion come with the bundle: fetched lazily they added two downloads one
// after another before anything could show, which on a phone ran past the loader's wait.
import { initReveal } from "./reveal.js";

// Start a module from its own file, only when `hook` matches something on the page.
// Tell the loader every start state is set.
const ready = () => window[document.documentElement.dataset.projectNamespace]?.boot?.ready();

export const lazy = (hook, load) => async (root = document) => {
  if (!root.querySelector(hook)) return;
  const init = await load();
  return init(root);
};

export const modules = [
  { name: "nav", init: initNav },
  { name: "accordions", init: lazy('[data-accordion="component"]', async () => (await import("./accordions.js")).initAccordions) },
  { name: "sectors", init: lazy("[data-sectors]", async () => (await import("./sectors.js")).initSectors) },
  { name: "folderCards", init: lazy("[data-stack]", async () => (await import("./folder-cards.js")).initFolderCards) },
  { name: "testimonials", init: lazy("[data-carousel]", async () => (await import("./testimonials.js")).initTestimonials) },
  { name: "globalReachField", init: lazy('[data-field]:not([data-field="false" i])', async () => (await import("./global-reach-field.js")).initGlobalReachField) },
  // Counters build their columns before the reveal hides the figures for their fade.
  { name: "counters", init: lazy("[data-odometer]", async () => (await import("./counters.js")).initCounters) },
  { name: "heroVideo", init: initHeroVideo },
  { name: "coverImages", init: initCoverImages },
  { name: "footerYear", init: initFooterYear },
  { name: "contactLinks", init: initContactLinks },
  { name: "teamLabels", init: initTeamLabels },
  { name: "inView", init: lazy("[data-in-view-watch]", async () => (await import("./in-view.js")).initInView) },
  // The reveal sets the last start states; when it settles (or finds nothing to reveal) the loader swaps
  // vantra-loading for vantra-ready.
  {
    name: "reveal",
    init: (root = document) => lazy('[data-reveal]:not([data-reveal="off"]), [data-heading-reveal]:not([data-heading-reveal="off" i], [data-heading-reveal="false" i])',
      async () => initReveal)(root).finally(ready),
  },
];
