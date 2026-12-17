/* Reveals (Motion and Motion+ splitText, eased like the CSS --ease-out):
   - [data-heading-reveal]: each line is a mask (heading-reveal_mask, clipped in CSS with room for descenders)
     and its words rise into it, 50ms apart, when 15% into the screen. ="hero" plays on load after 0.2s;
     CSS keeps it hidden while loading, like every title (shown first, it flashed whole before rising). ="off", or "False" from a Title with Reveal off, opts out.
   - [data-reveal="intro"] rises 1rem and fades in, [data-reveal="intro-x"] slides in from the left,
     80ms apart, from 0.6s; [data-reveal="media"] settles from 1.06 to 1.
   - [data-reveal] (empty) fades in and rises 1.5rem when its top passes 88% of the screen, once;
     [data-reveal="group"] does the same for its items (direct children, or collection items inside it).
     Whatever comes into view in the same frame moves as one group, 80ms apart.
   - [data-reveal="off"], or anything inside .w-condition-invisible, is left alone.
   Start states are data-reveal-start with --reveal-opacity and --reveal-transform (see motion.js).
   A split heading keeps its words as its accessible name: splitText hides each split word from assistive
   tech and stands in a visually hidden copy drawn by CSS generated content, which axe and some screen
   readers don't read, so the heading takes aria-label with its own text (unless it is named already),
   set once before the first split so re-splits leave it alone, and removed again on revert.
   CSS hides content while html.vantra-loading; once this has set every start state, the bundle tells
   the loader, which swaps it for vantra-ready. Reduced motion skips all of it. splitText loads only
   when the page has a heading to split, and starts loading as soon as the reveal starts. */
import { animate, inView, stagger as spread } from "motion";
import { EASE, EASE_EVEN, from, hold, inViewBatch, letGo, token } from "./motion.js";
import { release, setup } from "./setup.js";

const HEAD = '[data-heading-reveal]:not([data-heading-reveal="off" i], [data-heading-reveal="false" i])';
const SKIP = '.w-condition-invisible, [data-reveal="off"]';
const RISE = { opacity: "0", transform: "translateY(1.5rem)" };
const HEADING = { duration: 1, stagger: 0.05, delay: 0.2, margin: "0px 0px -15% 0px" };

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
    // Start splitText's download now, alongside everything else, not after the other reveals are set.
    const splitting = root.querySelector(HEAD) ? import("./split-text.js") : null;
    motion.addEventListener("change", () => {
      if (!motion.matches) release(root, "reveal");
    }, { signal });

    // A slow load: the loader has already shown the page (its time ran out before this arrived). What is on screen or
    // above it stays as it is, never hidden again to play its entrance: that read as a flash on iPhone. What is further
    // down still comes in as it scrolls into view.
    const html = document.documentElement;
    const shownAlready = html.classList.contains(`${html.dataset.projectNamespace}-ready`);
    const fresh = (el) => !shownAlready || el.getBoundingClientRect().top >= innerHeight;

    const reveal = token("--motion-reveal");
    const stagger = token("--motion-stagger");
    const intro = token("--motion-intro");
    // Every element given a start state, once each, so each is let go once when the reveal stops.
    const started = new Set();
    keep(() => started.forEach(letGo));

    const play = (elements, start, keyframes, options) => {
      const list = [...elements];
      for (const el of list) started.add(el);
      const animation = from(list, start, keyframes, options);
      keep(() => {
        animation?.cancel();
        for (const el of list) for (const key of Object.keys(keyframes)) el.style[key] = "";
      });
    };
    const late = { duration: reveal, ease: EASE, delay: spread(stagger, { startDelay: 0.6 }) };
    const shown = (sel) => [...root.querySelectorAll(sel)].filter((el) => !el.closest(SKIP) && fresh(el));
    play(shown('[data-reveal="intro"]'),
      { opacity: "0", transform: "translateY(1rem)" }, { opacity: [0, 1], transform: ["translateY(1rem)", "translateY(0rem)"] }, late);
    play(shown('[data-reveal="intro-x"]'),
      { opacity: "0", transform: "translateX(-0.75rem)" }, { opacity: [0, 1], transform: ["translateX(-0.75rem)", "translateX(0rem)"] }, late);
    play(shown('[data-reveal="media"]'),
      { transform: "scale(1.06)" }, { transform: ["scale(1.06)", "scale(1)"] }, { duration: intro, ease: EASE_EVEN });

    // An element inside a group comes in with the group only: played twice, the About figures came in out of order.
    const singles = [...root.querySelectorAll('[data-reveal=""]')]
      .filter((el) => !el.closest(SKIP) && !el.parentElement.closest('[data-reveal="group"]') && fresh(el));
    const groups = [...root.querySelectorAll('[data-reveal="group"]')].filter((el) => !el.closest(SKIP) && fresh(el));
    const items = new Map([...singles.map((el) => [el, [el]]), ...groups.map((el) => [el, groupItems(el)])]);
    for (const list of items.values()) for (const el of list) {
      hold(el, RISE);
      started.add(el);
    }
    keep(inViewBatch(items.keys(), (batch) => {
      play(batch.flatMap((target) => items.get(target)), RISE,
        { opacity: [0, 1], transform: ["translateY(1.5rem)", "translateY(0rem)"] }, { duration: reveal, ease: EASE, delay: spread(stagger) });
    }, { margin: "0px 0px -12% 0px", amount: 0 }));

    // Headings are chosen once splitText has arrived, not before: on a slow phone the loader can show the page while it
    // downloads, and a heading split then on screen was seen whole, hidden and risen again (Tim, 16 December).
    // They also wait for the fonts: arriving from another page the bundle is cached and ran first, so a font landing
    // mid-rise split the heading again and it rose twice (Tim, 17 December).
    if (root.querySelector(HEAD) && splitting) {
      const [{ splitText }] = await Promise.all([splitting, document.fonts?.ready]);
      if (signal.aborted) return;
      const shownNow = html.classList.contains(`${html.dataset.projectNamespace}-ready`);
      const headings = [...root.querySelectorAll(HEAD)].filter((el) => !shownNow || el.getBoundingClientRect().top >= innerHeight);
      for (const h of headings) splitHeading(h, splitText, keep);
    }
  });
}

// The text a heading reads as, before it is split: a line break counts as a space, soft hyphens drop.
function headingText(el) {
  const copy = el.cloneNode(true);
  for (const br of copy.querySelectorAll("br")) br.replaceWith(" ");
  return copy.textContent.replace(/\u00ad/g, "").replace(/\s+/g, " ").trim();
}

// Names the heading with its own text while its words are split, unless it is named already.
function nameHeading(h, keep) {
  if (h.hasAttribute("aria-label") || h.hasAttribute("aria-labelledby")) return;
  const text = headingText(h);
  if (!text) return;
  h.setAttribute("aria-label", text);
  keep(() => h.removeAttribute("aria-label"));
}

function splitHeading(h, splitText, keep) {
  h.setAttribute("data-heading-split", "");
  keep(() => h.removeAttribute("data-heading-split"));
  nameHeading(h, keep);
  const hero = h.dataset.headingReveal === "hero";
  let played = false;
  let finished = false;
  let go = hero;
  let words = [];
  const rise = () => {
    played = true;
    const risen = words;
    const animation = animate(risen, { transform: ["translateY(130%)", "translateY(0%)"] }, {
      duration: HEADING.duration,
      ease: EASE,
      delay: spread(HEADING.stagger, { startDelay: hero ? HEADING.delay : 0 }),
    });
    keep(() => {
      animation.cancel();
      for (const word of risen) {
        letGo(word);
        word.style.transform = "";
      }
    });
    animation.then(() => {
      finished = true;
      risen.forEach(letGo);
    });
    return animation;
  };
  // Splits again when the width changes or a font loads. A heading that has risen stays up; one split again mid-rise
  // (a web font arriving) rises again from the start with its new words, instead of snapping to rest in one frame.
  const split = splitText(h, (result) => {
    words = result.words;
    if (finished) return;
    for (const word of words) hold(word, { transform: "translateY(130%)" });
    if (go || played) return rise();
  }, { wordClass: "heading-reveal_word", lineClass: "heading-reveal_line heading-reveal_mask" });
  keep(() => split?.revert());
  if (!hero) {
    keep(inView(h, () => {
      go = true;
      if (!played) rise();
    }, { margin: HEADING.margin }));
  }
}
