/* Reveals (Motion and Motion+ splitText, eased like the CSS --ease-out):
   - [data-heading-reveal]: each line is a mask (heading-reveal_mask, clipped in CSS with room for descenders)
     and its words rise into it, 50ms apart, when 15% into the screen. ="hero" plays on load after 0.2s;
     it is not hidden by CSS first (it is the page's largest text): its words are hidden in the frame they
     are split, then rise. ="off" opts out.
   - [data-reveal="intro"] rises 16px and fades in, [data-reveal="intro-x"] slides in from the left,
     80ms apart, from 0.6s; [data-reveal="media"] settles from 1.06 to 1.
   - [data-reveal] (empty) fades in and rises 24px when its top passes 88% of the screen, once;
     [data-reveal="group"] does the same for its items (direct children, or collection items inside it).
     Whatever comes into view in the same frame moves as one group, 80ms apart.
   - [data-reveal="off"], or anything inside .w-condition-invisible, is left alone.
   Durations come from the motion tokens. CSS hides content until html.reveal-ready (at most 1.2s);
   reduced motion skips all of it. splitText loads only when the page has a heading to split. */
import { animate, inView, stagger as spread } from "motion";
import { EASE, EASE_EVEN, from, inViewBatch, token } from "./motion.js";

const HEAD = '[data-heading-reveal]:not([data-heading-reveal="off"])';
const SKIP = '.w-condition-invisible, [data-reveal="off"]';
const RISE = { opacity: "0", transform: "translateY(24px)" };

// A group's items: its direct children, or the collection items inside a collection list child.
export function groupItems(group) {
  return [...group.children].flatMap((child) => {
    const items = child.matches(".w-dyn-item") ? [child] : [...child.querySelectorAll(".w-dyn-item")];
    return items.length ? items : [child];
  }).filter((el) => !el.closest(SKIP));
}

export async function initReveal(root = document) {
  const html = document.documentElement;
  const done = () => html.classList.add("reveal-ready");
  if (html.hasAttribute("data-reveal-init")) return;
  html.setAttribute("data-reveal-init", "");
  if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return done();

  const reveal = token("--motion-reveal");
  const stagger = token("--motion-stagger");
  const intro = token("--motion-intro");

  const late = { duration: reveal, ease: EASE, delay: spread(stagger, { startDelay: 0.6 }) };
  from(root.querySelectorAll('[data-reveal="intro"]'),
    { opacity: "0", transform: "translateY(16px)" }, { opacity: [0, 1], transform: ["translateY(16px)", "translateY(0px)"] }, late);
  from(root.querySelectorAll('[data-reveal="intro-x"]'),
    { opacity: "0", transform: "translateX(-12px)" }, { opacity: [0, 1], transform: ["translateX(-12px)", "translateX(0px)"] }, late);
  from(root.querySelectorAll('[data-reveal="media"]'),
    { transform: "scale(1.06)" }, { transform: ["scale(1.06)", "scale(1)"] }, { duration: intro, ease: EASE_EVEN });

  const singles = [...root.querySelectorAll('[data-reveal=""]')].filter((el) => !el.closest(SKIP));
  const groups = [...root.querySelectorAll('[data-reveal="group"]')].filter((el) => !el.closest(SKIP));
  const items = new Map([...singles.map((el) => [el, [el]]), ...groups.map((el) => [el, groupItems(el)])]);
  for (const list of items.values()) for (const el of list) Object.assign(el.style, RISE);
  inViewBatch(items.keys(), (batch) => {
    from(batch.flatMap((target) => items.get(target)), RISE,
      { opacity: [0, 1], transform: ["translateY(24px)", "translateY(0px)"] }, { duration: reveal, ease: EASE, delay: spread(stagger) });
  }, { margin: "0px 0px -12% 0px", amount: 0 });

  const headings = [...root.querySelectorAll(HEAD)].filter((h) => !h.hasAttribute("data-heading-split"));
  if (headings.length) {
    const { splitText } = await import("./split-text.js");
    for (const h of headings) splitHeading(h, splitText);
  }
  done();
}

function splitHeading(h, splitText) {
  const cfg = (window.headingReveal ||= { duration: 1, stagger: 0.05, delay: 0.2, margin: "0px 0px -15% 0px" });
  h.setAttribute("data-heading-split", "");
  const hero = h.dataset.headingReveal === "hero";
  let played = false;
  let go = hero;
  let words = [];
  const rise = () => {
    played = true;
    return animate(words, { transform: ["translateY(130%)", "translateY(0%)"] }, {
      duration: cfg.duration,
      ease: EASE,
      delay: spread(cfg.stagger, { startDelay: hero ? cfg.delay : 0 }),
    });
  };
  // Splits again when the width changes or a font loads; a heading that has risen stays up.
  splitText(h, (result) => {
    words = result.words;
    if (played) return;
    for (const word of words) word.style.transform = "translateY(130%)";
    if (go) return rise();
  }, { wordClass: "heading-reveal_word", lineClass: "heading-reveal_line heading-reveal_mask" });
  if (!hero) {
    const stop = inView(h, () => {
      stop();
      go = true;
      if (!played) rise();
    }, { margin: cfg.margin });
  }
}
