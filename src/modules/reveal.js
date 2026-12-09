/* Reveals (Motion and Motion+ splitText, eased like the CSS --ease-out):
   - [data-heading-reveal]: each line is a mask (heading-reveal_mask, clipped in CSS with room for descenders)
     and its words rise into it, 50ms apart, when 15% into the screen. ="hero" plays on load after 0.2s;
     it is not hidden by CSS first (it is the page's largest text): its words are hidden in the frame they
     are split, then rise. ="off", or "False" from a Title with Reveal off, opts out.
   - [data-reveal="intro"] rises 16px and fades in, [data-reveal="intro-x"] slides in from the left,
     80ms apart, from 0.6s; [data-reveal="media"] settles from 1.06 to 1.
   - [data-reveal] (empty) fades in and rises 24px when its top passes 88% of the screen, once;
     [data-reveal="group"] does the same for its items (direct children, or collection items inside it).
     Whatever comes into view in the same frame moves as one group, 80ms apart.
   - [data-reveal="off"], or anything inside .w-condition-invisible, is left alone.
   Start states are data-reveal-start with --reveal-opacity and --reveal-transform (see motion.js).
   CSS hides content while html.vantra-loading; once this has set every start state, the bundle tells
   the loader, which swaps it for vantra-ready. Reduced motion skips all of it. splitText loads only
   when the page has a heading to split. */
import { animate, inView, stagger as spread } from "motion";
import { EASE, EASE_EVEN, from, hold, inViewBatch, letGo, token } from "./motion.js";
import { release, setup } from "./setup.js";

const HEAD = '[data-heading-reveal]:not([data-heading-reveal="off" i], [data-heading-reveal="false" i])';
const SKIP = '.w-condition-invisible, [data-reveal="off"]';
const RISE = { opacity: "0", transform: "translateY(24px)" };

// A group's items: its direct children, or the collection items inside a collection list child.
export function groupItems(group) {
  return [...group.children].flatMap((child) => {
    const items = child.matches(".w-dyn-item") ? [child] : [...child.querySelectorAll(".w-dyn-item")];
    return items.length ? items : [child];
  }).filter((el) => !el.closest(SKIP));
}

export function initReveal(root = document) {
  return setup("reveal", root, async ({ keep, signal }) => {
    const motion = matchMedia("(prefers-reduced-motion: no-preference)");
    if (!motion.matches) return;
    motion.addEventListener("change", () => {
      if (!motion.matches) release(root, "reveal");
    }, { signal });

    const reveal = token("--motion-reveal");
    const stagger = token("--motion-stagger");
    const intro = token("--motion-intro");
    const started = [];
    keep(() => started.forEach(letGo));

    const play = (elements, start, keyframes, options) => {
      const list = [...elements];
      started.push(...list);
      const animation = from(list, start, keyframes, options);
      keep(() => {
        animation?.cancel();
        for (const el of list) {
          letGo(el);
          for (const key of Object.keys(keyframes)) el.style[key] = "";
        }
      });
    };
    const late = { duration: reveal, ease: EASE, delay: spread(stagger, { startDelay: 0.6 }) };
    play(root.querySelectorAll('[data-reveal="intro"]'),
      { opacity: "0", transform: "translateY(16px)" }, { opacity: [0, 1], transform: ["translateY(16px)", "translateY(0px)"] }, late);
    play(root.querySelectorAll('[data-reveal="intro-x"]'),
      { opacity: "0", transform: "translateX(-12px)" }, { opacity: [0, 1], transform: ["translateX(-12px)", "translateX(0px)"] }, late);
    play(root.querySelectorAll('[data-reveal="media"]'),
      { transform: "scale(1.06)" }, { transform: ["scale(1.06)", "scale(1)"] }, { duration: intro, ease: EASE_EVEN });

    const singles = [...root.querySelectorAll('[data-reveal=""]')].filter((el) => !el.closest(SKIP));
    const groups = [...root.querySelectorAll('[data-reveal="group"]')].filter((el) => !el.closest(SKIP));
    const items = new Map([...singles.map((el) => [el, [el]]), ...groups.map((el) => [el, groupItems(el)])]);
    for (const list of items.values()) for (const el of list) {
      hold(el, RISE);
      started.push(el);
    }
    keep(inViewBatch(items.keys(), (batch) => {
      play(batch.flatMap((target) => items.get(target)), RISE,
        { opacity: [0, 1], transform: ["translateY(24px)", "translateY(0px)"] }, { duration: reveal, ease: EASE, delay: spread(stagger) });
    }, { margin: "0px 0px -12% 0px", amount: 0 }));

    const headings = [...root.querySelectorAll(HEAD)];
    if (headings.length) {
      const { splitText } = await import("./split-text.js");
      if (signal.aborted) return;
      for (const h of headings) splitHeading(h, splitText, keep);
    }
  });
}

function splitHeading(h, splitText, keep) {
  const cfg = (window.headingReveal ||= { duration: 1, stagger: 0.05, delay: 0.2, margin: "0px 0px -15% 0px" });
  h.setAttribute("data-heading-split", "");
  keep(() => h.removeAttribute("data-heading-split"));
  const hero = h.dataset.headingReveal === "hero";
  let played = false;
  let go = hero;
  let words = [];
  const rise = () => {
    played = true;
    const risen = words;
    const animation = animate(risen, { transform: ["translateY(130%)", "translateY(0%)"] }, {
      duration: cfg.duration,
      ease: EASE,
      delay: spread(cfg.stagger, { startDelay: hero ? cfg.delay : 0 }),
    });
    keep(() => {
      animation.cancel();
      for (const word of risen) {
        letGo(word);
        word.style.transform = "";
      }
    });
    animation.then(() => risen.forEach(letGo));
    return animation;
  };
  // Splits again when the width changes or a font loads; a heading that has risen stays up.
  const split = splitText(h, (result) => {
    words = result.words;
    if (played) return;
    for (const word of words) hold(word, { transform: "translateY(130%)" });
    if (go) return rise();
  }, { wordClass: "heading-reveal_word", lineClass: "heading-reveal_line heading-reveal_mask" });
  keep(() => split?.revert());
  if (!hero) {
    keep(inView(h, () => {
      go = true;
      if (!played) rise();
    }, { margin: cfg.margin }));
  }
}
