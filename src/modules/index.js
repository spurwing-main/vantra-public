// Import each module here. Keep the start order explicit.
import { initNav } from "./nav.js";
import { initAccordions } from "./accordions.js";
import { initSectors } from "./sectors.js";
import { initFolderCards } from "./folder-cards.js";
import { initTestimonials } from "./testimonials.js";
import { initGlobalReachField } from "./global-reach-field.js";
import { initCounters } from "./counters.js";
import { initMarquee } from "./marquee.js";
import { initVideo } from "./video.js";
import { initHeroVideo } from "./hero-video.js";
import { initFooterYear } from "./footer-year.js";
import { initReveal } from "./reveal.js";
import { initPress } from "./press.js";
import { initInView } from "./in-view.js";

export const modules = [
  { name: "nav", init: initNav },
  { name: "accordions", init: initAccordions },
  { name: "sectors", init: initSectors },
  { name: "folderCards", init: initFolderCards },
  { name: "testimonials", init: initTestimonials },
  { name: "globalReachField", init: initGlobalReachField },
  // Counters build their columns before the reveal hides the figures for their fade.
  { name: "counters", init: initCounters },
  { name: "marquee", init: initMarquee },
  { name: "video", init: initVideo },
  { name: "heroVideo", init: initHeroVideo },
  { name: "footerYear", init: initFooterYear },
  { name: "press", init: initPress },
  { name: "inView", init: initInView },
  { name: "reveal", init: initReveal },
];
