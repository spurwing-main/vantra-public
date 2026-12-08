/* Shared motion pieces: the motion tokens, the two eases, a start-state helper and an in-view batcher. */
import { animate, inView } from "motion";

export const EASE = [0.16, 1, 0.3, 1]; // expo.out, the CSS --ease-out
export const EASE_EVEN = [0.5, 1, 0.89, 1]; // power2.out: a long, even settle

// A motion token (--motion-reveal and the like) in seconds; it may be written in ms or s.
export function token(name, fallback = 0) {
  const value = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  const number = parseFloat(value);
  if (Number.isNaN(number)) return fallback;
  return value.endsWith("ms") ? number / 1000 : number;
}

// Set a start state now (so nothing shows before it moves) and take it off when the move ends.
export function from(elements, start, keyframes, options) {
  const list = [...elements];
  if (!list.length) return;
  for (const el of list) Object.assign(el.style, start);
  return animate(list, keyframes, options).then(() => {
    for (const el of list) for (const key of Object.keys(start)) el.style[key] = "";
  });
}

// Each target fires once when it comes into view; targets that come in during the same frame
// are handed over together, so they can move as one group.
export function inViewBatch(targets, onBatch, options) {
  let batch = [];
  const flush = () => {
    const group = batch;
    batch = [];
    onBatch(group);
  };
  for (const target of targets) {
    const stop = inView(target, () => {
      stop();
      if (!batch.length) requestAnimationFrame(flush);
      batch.push(target);
    }, options);
  }
}
