/* Shared motion pieces: the motion tokens, the two eases, a start-state helper and an in-view batcher. */
import { animate, inView } from "motion";

export const EASE = [0.16, 1, 0.3, 1]; // expo.out, the CSS --ease-out
export const EASE_EVEN = [0.5, 1, 0.89, 1]; // power2.out: a long, even settle
// Folds and slides that must read as one even movement on iPhone (FAQ answers, step rows): CSS ease over 400ms. The
// steep expo.out covered most of the distance in the first two frames, which read as a jump.
export const EASE_FOLD = [0.25, 0.1, 0.25, 1];
export const FOLD_TIME = 0.4;

// A motion token (--motion-reveal and the like) in seconds; it may be written in ms or s.
export function token(name, fallback = 0) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const number = parseFloat(value);
  if (Number.isNaN(number)) return fallback;
  return value.endsWith("ms") ? number / 1000 : number;
}

// A start state is data-reveal-start with --reveal-opacity and --reveal-transform; CSS applies them
// ([data-reveal-start] { opacity: var(--reveal-opacity, 1); transform: var(--reveal-transform, none) }).
export function hold(el, { opacity, transform } = {}) {
  el.setAttribute("data-reveal-start", "");
  if (opacity !== undefined) el.style.setProperty("--reveal-opacity", opacity);
  if (transform !== undefined) el.style.setProperty("--reveal-transform", transform);
}

export function letGo(el) {
  el.removeAttribute("data-reveal-start");
  el.style.removeProperty("--reveal-opacity");
  el.style.removeProperty("--reveal-transform");
}

// Set a start state now (so nothing shows before it moves) and take it off when the move ends,
// with whatever Motion left inline. Returns the animation, so it can be stopped.
export function from(elements, start, keyframes, options) {
  const list = [...elements];
  if (!list.length) return;
  for (const el of list) hold(el, start);
  const animation = animate(list, keyframes, options);
  animation.then(() => {
    for (const el of list) {
      letGo(el);
      for (const key of Object.keys(keyframes)) el.style[key] = "";
    }
  });
  return animation;
}

// Each target fires once when it comes into view; targets that come in during the same frame
// are handed over together, so they can move as one group. Returns a function that stops watching.
export function inViewBatch(targets, onBatch, options) {
  let batch = [];
  let frame = 0;
  const flush = () => {
    frame = 0;
    const group = batch;
    batch = [];
    onBatch(group);
  };
  const stops = [...targets].map((target) => {
    const stop = inView(target, () => {
      stop();
      if (!batch.length) frame = requestAnimationFrame(flush);
      batch.push(target);
    }, options);
    return stop;
  });
  return () => {
    cancelAnimationFrame(frame);
    for (const stop of stops) stop();
  };
}
