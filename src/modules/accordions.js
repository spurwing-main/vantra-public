import { animate } from "motion";
import { EASE, token } from "./motion.js";
import { setup } from "./setup.js";

// Accordions (FAQ lists and How we work steps): each list ([data-accordion="component"])
// opens and closes its own items. Without this script every answer stays open and readable.
// Closed answers stay in the markup and are inert, so links cannot receive focus while folded.
// The fold height is Motion (below), except Steps, which slide (swap); the fade and timings are CSS (misc, motion).
// Opening one item and closing the other happen in the same frame; while they move, the
// clicked question is held where it was on screen, so the page does not jump.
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

  // Heights are driven by Motion (interruptible: a new click starts from wherever the fold is). The CSS keeps
  // the folded and open looks; [data-accordion-motion] turns its own height transition off, and while an item
  // closes [data-accordion-closing] keeps its text laid out so it folds away rather than vanishing.
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  list.setAttribute("data-accordion-motion", "");
  const fold = (part, open, from, after) => {
    const { panel, item } = part;
    const instant = !list.hasAttribute("data-accordion-ready") || still.matches || item.hasAttribute("data-accordion-instant");
    item.toggleAttribute("data-accordion-closing", !open && !instant);
    panel.style.height = "";
    const to = open ? panel.getBoundingClientRect().height : 0;
    if (instant || from === to) {
      item.removeAttribute("data-accordion-closing");
      after?.();
      return;
    }
    part.anim = animate(panel, { height: [`${from}px`, `${to}px`] }, { duration: token("--motion-base", 0.3), ease: EASE });
    part.anim.then(() => {
      if (item.dataset.accordionOpen !== String(open)) return;
      panel.style.height = "";
      item.removeAttribute("data-accordion-closing");
      after?.();
    });
  };

  const mark = (part, open) => {
    if (!open && part.panel.contains(document.activeElement)) part.trigger.focus();
    part.inner.inert = !open;
    part.item.dataset.accordionOpen = String(open);
    part.trigger.setAttribute("aria-expanded", String(open));
  };
  const set = (part, open) => {
    // Where the fold is now (mid-way, if it is still moving), before the state changes the layout.
    part.anim?.stop();
    const from = part.panel.getBoundingClientRect().height;
    mark(part, open);
    fold(part, open, from);
  };

  // Steps (tabs): the step changes at once, then each row that moved slides from where it was on screen to its new
  // place, and the opening answer is uncovered from the top at the same pace. Only transform and clip-path move, so
  // no height changes while it plays: Safari has no page layout to redo each frame (a height fold jittered there).
  const swap = (target) => {
    const before = parts.map((p) => p.item.getBoundingClientRect().top);
    for (const p of parts) {
      p.anim?.stop();
      p.slide?.stop();
      p.item.style.transform = "";
      p.panel.style.clipPath = "";
      p.panel.style.height = "";
      p.item.removeAttribute("data-accordion-closing");
    }
    for (const p of parts) mark(p, p === target);
    if (!list.hasAttribute("data-accordion-ready") || still.matches) return;
    const options = { duration: token("--motion-base", 0.3), ease: EASE };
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

  // Hold the clicked question still while the items above it fold: whenever the fold moves it
  // down or up the page, scroll by the same amount (straight away, then each frame). Scrolling
  // by the visitor does not move it on the page, so it is never undone.
  let hold = 0;
  keep(() => {
    hold++;
    for (const p of parts) {
      p.anim?.stop();
      p.slide?.stop();
      p.item.style.transform = "";
      p.panel.style.clipPath = "";
      p.inner.inert = false;
      p.trigger.setAttribute("aria-expanded", "true");
      p.panel.style.height = "";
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
  });
  const where = (el) => el.getBoundingClientRect().top + window.scrollY;
  const holdStill = (trigger, change) => {
    let last = where(trigger);
    const id = ++hold;
    const start = performance.now();
    const fix = () => {
      // Small moves add up: only take a new baseline once the page has actually scrolled.
      const now = where(trigger);
      if (Math.abs(now - last) >= 0.5) {
        window.scrollBy(0, now - last);
        last = now;
      }
    };
    change();
    fix();
    const step = () => {
      if (id !== hold) return;
      fix();
      // Hold for the length of the fold (and while anything in the list still moves), at most a second. Safari may
      // start transitions a frame late or keep finished ones listed, so time is the main guide.
      const moving = list.getAnimations({ subtree: true }).some((a) => a.playState === "running" || a.pending);
      const elapsed = performance.now() - start;
      if ((elapsed < 450 || moving) && elapsed < 1000) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  };

  // An open item above the one being opened closes at once (the page scrolls by the same amount in the same frame),
  // so the clicked question never moves; only the opening item animates. Items below close with the usual fold.
  const above = (other, part) => other.item.compareDocumentPosition(part.item) & Node.DOCUMENT_POSITION_FOLLOWING;
  const show = (part) => {
    if (tabs) {
      swap(part);
      showImage(part);
      return;
    }
    // Steps are always one at a time (swap); other lists follow their multiple-answer setting.
    if (closeOthers)
      for (const other of parts) {
        if (other === part) continue;
        if (other.item.dataset.accordionOpen === "true" && above(other, part)) {
          other.item.setAttribute("data-accordion-instant", "");
          requestAnimationFrame(() => requestAnimationFrame(() => other.item.removeAttribute("data-accordion-instant")));
        }
        set(other, false);
      }
    set(part, true);
    showImage(part);
  };

  for (const part of parts) {
    set(part, false);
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
      else holdStill(part.trigger, () => (open ? set(part, false) : show(part)));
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
