import { animate } from "motion";
import { EASE_FOLD, FOLD_TIME } from "./motion.js";
import { setup } from "./setup.js";

// Accordions (FAQ lists and How we work steps): each list ([data-accordion="component"])
// opens and closes its own items. Without this script every answer stays open and readable.
// Closed answers stay in the markup and are inert, so links cannot receive focus while folded.
// The fold height is the browser's own animation (below), except Steps, which slide (swap); the fade and timings are
// CSS (misc, motion). Opening one item and closing the other start in the same frame and slide together; the page
// never scrolls, so a question above that shuts lets the clicked one glide up. Scrolling the
// page to hold it still flashed on iPhone, where Safari can show the scroll a frame after the fold.
// A list inside [data-accordion-open-first] starts with its first item open. When its section
// ([data-steps]) also has a photo marked [data-step-media] (How we work), the list acts as tabs: one step is
// always open, and each step's photo ([data-step-image]) is moved beside that photo and fades
// in when its step opens. The tabs also play by themselves (not under reduced motion): each
// step's underline fills over its time (CSS) and its end opens the next step. They pause while
// the pointer or keyboard focus is in the section (a click on a step restarts and runs its timer), and while the steps
// are not in view or the tab is hidden: they wait until half the list (or half the screen) is in view, pause when it
// scrolls away and carry on from where they were when it comes back (no pause button: none is designed). Every answer box takes the tallest
// answer's height (--accordion-answer-min-h on the list), so the section never changes height as steps change; where
// each open step keeps its own height (phones), the CSS floors the list at --accordion-list-min-h instead.
let count = 0;

// "In view" for the step timer: half of the list, or (for a list taller than the screen) half the screen's height.
export function enoughInView(entry, screenHeight = window.innerHeight) {
  if (!entry.isIntersecting) return false;
  return entry.intersectionRatio >= 0.5 || entry.intersectionRect.height >= screenHeight / 2;
}

export function initAccordions(root = document) {
  for (const list of root.querySelectorAll('[data-accordion="component"]')) {
    setup("accordion", list, ({ signal, keep }) => start(list, signal, keep));
  }
}

function start(list, signal, keep) {
  // "One answer open at a time" on the list: Webflow writes the attribute as "True" or "False".
  const closeOthers = /^true$/i.test(list.dataset.accordionCloseOthers);
  const openFirst = !!list.closest("[data-accordion-open-first]");
  const parts = [];

  for (const item of list.querySelectorAll('[data-accordion="item"]')) {
    if (item.closest('[data-accordion="component"]') !== list) continue;
    const trigger = item.querySelector('[data-accordion="trigger"]');
    const panel = item.querySelector('[data-accordion="content"]');
    const inner = panel?.firstElementChild;
    if (!trigger || !inner) continue;
    panel.id ||= `faq-answer-${++count}`;
    trigger.setAttribute("aria-controls", panel.id);
    const image = item.querySelector("[data-step-image]");
    parts.push({ item, trigger, panel, inner, image, imageParent: image?.parentNode, imageNext: image?.nextSibling });
  }

  // Step photos: move each step's photo (with a src) next to the section photo.
  const section = list.closest("[data-steps]");
  const media = openFirst ? section?.querySelector("[data-step-media]") : null;
  const tabs = !!media;
  if (media) {
    for (const part of parts) {
      if (part.image?.getAttribute("src")) media.parentElement.append(part.image);
      else part.image = null;
    }
  }
  let shown = null;
  const showImage = (part) => {
    if (!media || !part.image || part.image === shown) return;
    for (const p of parts) if (p.image && p.image !== shown) p.image.removeAttribute("data-step-shown");
    shown?.setAttribute("data-step-shown", "before");
    part.image.setAttribute("data-step-shown", "now");
    shown = part.image;
  };

  // Heights are a browser animation (interruptible: a new click starts from wherever the fold is). The CSS keeps
  // the folded and open looks; [data-accordion-motion] turns its own height transition off, and while an item
  // closes [data-accordion-closing] keeps its text laid out so it folds away rather than vanishing.
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  list.setAttribute("data-accordion-motion", "");
  const mark = (part, open) => {
    if (!open && part.panel.contains(document.activeElement)) part.trigger.focus();
    part.inner.inert = !open;
    part.item.dataset.accordionOpen = String(open);
    part.trigger.setAttribute("aria-expanded", String(open));
  };
  // Each change is [part, open]. Every fold's height is read before any state changes, and every new height after
  // them all, so a click works out the page's styles twice rather than once per answer (slow on phones).
  const set = (changes) => {
    // Where each fold is now (mid-way, if it is still moving), before the state changes the layout.
    const from = changes.map(([part]) => part.panel.getBoundingClientRect().height);
    const instant = !list.hasAttribute("data-accordion-ready") || still.matches;
    for (const [part, open] of changes) {
      part.anim?.cancel();
      mark(part, open);
      part.item.toggleAttribute("data-accordion-closing", !open && !instant);
    }
    const to = changes.map(([part, open]) => (open ? part.panel.getBoundingClientRect().height : 0));
    changes.forEach(([part, open], i) => {
      const { panel, item } = part;
      if (instant || from[i] === to[i]) {
        item.removeAttribute("data-accordion-closing");
        return;
      }
      // The browser runs the frames, not the script, so Safari keeps them even when the page is busy.
      part.anim = panel.animate({ height: [`${from[i]}px`, `${to[i]}px`] }, { duration: FOLD_TIME * 1000, easing: `cubic-bezier(${EASE_FOLD})` });
      part.anim.onfinish = () => {
        if (item.dataset.accordionOpen === String(open)) item.removeAttribute("data-accordion-closing");
      };
    });
  };

  // Steps (tabs): the step changes at once, then each row that moved slides from where it was on screen to its new
  // place, and the opening answer is uncovered from the top at the same pace. Only transform and clip-path move, so
  // no height changes while it plays: Safari has no page layout to redo each frame (a height fold jittered there).
  const swap = (target) => {
    const before = parts.map((p) => p.item.getBoundingClientRect().top);
    for (const p of parts) {
      p.anim?.cancel();
      p.slide?.stop();
      p.item.style.transform = "";
      p.panel.style.clipPath = "";
      p.item.removeAttribute("data-accordion-closing");
    }
    for (const p of parts) mark(p, p === target);
    if (!list.hasAttribute("data-accordion-ready") || still.matches) return;
    const options = { duration: FOLD_TIME, ease: EASE_FOLD };
    parts.forEach((p, i) => {
      const by = before[i] - p.item.getBoundingClientRect().top;
      if (Math.abs(by) >= 0.5) p.slide = animate(p.item, { transform: [`translateY(${by}px)`, "none"] }, options);
    });
    const reveal = animate(target.panel, { clipPath: ["inset(0 0 100% 0)", "inset(0 0 0% 0)"] }, options);
    target.anim = reveal;
    reveal.then(() => {
      if (target.anim === reveal) target.panel.style.clipPath = "";
    });
  };

  keep(() => {
    for (const p of parts) {
      p.anim?.cancel();
      p.slide?.stop();
      p.item.style.transform = "";
      p.panel.style.clipPath = "";
      p.inner.inert = false;
      p.trigger.setAttribute("aria-expanded", "true");
      p.item.removeAttribute("data-accordion-open");
      p.item.removeAttribute("data-accordion-closing");
      p.image?.removeAttribute("data-step-shown");
      if (p.image && p.imageParent) p.imageParent.insertBefore(p.image, p.imageNext?.parentNode === p.imageParent ? p.imageNext : null);
    }
    list.removeAttribute("data-accordion-motion");
    list.removeAttribute("data-accordion-ready");
    list.removeAttribute("data-autoplay");
    list.removeAttribute("data-autoplay-paused");
    list.style.removeProperty("--accordion-answer-min-h");
    list.style.removeProperty("--accordion-list-min-h");
  });
  // Opening one closes the others (when the list asks): all of them slide in the same frame.
  const show = (part) => {
    if (tabs) {
      swap(part);
      showImage(part);
      return;
    }
    // Steps are always one at a time (swap); other lists follow their multiple-answer setting.
    const others = closeOthers ? parts.filter((other) => other !== part) : [];
    set([...others.map((other) => [other, false]), [part, true]]);
    showImage(part);
  };

  set(parts.map((part) => [part, false]));
  for (const part of parts) {
    part.trigger.addEventListener("click", () => {
      const open = part.trigger.getAttribute("aria-expanded") === "true";
      if (open && tabs) {
        // Reset the existing CSS clock without folding the answer or changing its photo.
        for (const animation of part.item.getAnimations({ subtree: true })) {
          if (animation.animationName === "step-timer") animation.currentTime = 0;
        }
        return;
      }
      // Steps (tabs): the page never scrolls; the list keeps one height, so only rows below the change move.
      if (tabs) show(part);
      else if (open) set([[part, false]]);
      else show(part);
    }, { signal });
  }

  if (parts[0] && openFirst) show(parts[0]);

  if (tabs) {
    const evenOut = () => {
      list.style.removeProperty("--accordion-answer-min-h");
      list.style.removeProperty("--accordion-list-min-h");
      const tallest = Math.max(0, ...parts.map((p) => p.inner.scrollHeight));
      list.style.setProperty("--accordion-answer-min-h", `${tallest}px`);
      // The list's height with its tallest step open (every row without its answer, plus the tallest answer), for
      // layouts where each open step keeps its own text height (phones): what follows the list never moves.
      const box = (el) => el.getBoundingClientRect().height;
      const rows = parts.reduce((sum, p) => sum + box(p.item) - box(p.panel), 0);
      const rest = box(list) - parts.reduce((sum, p) => sum + box(p.item), 0);
      list.style.setProperty("--accordion-list-min-h", `${Math.ceil(rest + rows + tallest)}px`);
    };
    evenOut();
    keep(new ResizeObserver(evenOut)).observe(list);
    addEventListener("load", evenOut, { signal }); // again once the web fonts are in: the text wraps differently

    {
      const why = new Set();
      const pause = (reason, on) => {
        if (on) why.add(reason);
        else why.delete(reason);
        list.toggleAttribute("data-autoplay-paused", why.size > 0);
      };
      const setMotion = () => list.toggleAttribute("data-autoplay", !still.matches);
      setMotion();
      still.addEventListener("change", setMotion, { signal });
      list.addEventListener("animationend", (event) => {
        if (event.animationName !== "step-timer" || still.matches || !list.hasAttribute("data-autoplay")) return;
        const at = parts.findIndex((p) => p.item.dataset.accordionOpen === "true");
        show(parts[(at + 1) % parts.length]);
      }, { signal });
      section.addEventListener("pointerenter", (event) => event.pointerType === "mouse" && pause("pointer", true), { signal });
      section.addEventListener("pointerleave", () => pause("pointer", false), { signal });
      // Keyboard focus pauses; focus left by a mouse click does not (the click is the visitor choosing a step).
      section.addEventListener("focusin", (event) => event.target.matches?.(":focus-visible") && pause("focus", true), { signal });
      // A click picks a step and its timer starts from 0 and runs, even with the pointer still over the
      // section; leaving and coming back pauses again.
      list.addEventListener("click", (event) => {
        if (!event.target.closest('[data-accordion="trigger"]')) return;
        pause("pointer", false);
        if (!document.activeElement?.matches?.(":focus-visible")) pause("focus", false);
      }, { signal });
      section.addEventListener("focusout", (event) => {
        if (!section.contains(event.relatedTarget)) pause("focus", false);
      }, { signal });
      // Off screen until the observer says otherwise, so no step runs before the list is seen.
      pause("screen", true);
      keep(new IntersectionObserver((entries) => {
        const entry = entries[entries.length - 1];
        pause("screen", !enoughInView(entry));
      }, { threshold: [0, 0.25, 0.5, 0.75, 1] })).observe(list);
      document.addEventListener("visibilitychange", () => pause("hidden", document.hidden), { signal });
    }
  }

  // Animate from the next frame, so the answers close at once on load.
  requestAnimationFrame(() => {
    if (!signal.aborted) list.setAttribute("data-accordion-ready", "");
  });
}
