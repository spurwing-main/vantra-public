/* Figures ([data-odometer]): each digit rolls in its own column, up from 0
   through a full turn to its value (so a 0 rolls too), right to left, once when the figure comes on screen (0.2s in, as its fade starts), 60ms apart, 1.2s, eased out. Signs such as "+"
   stay still. The columns are built resting on the final digits, so the figure reads right before and
   if the roll never runs; screen readers get the figure as one visually hidden text and the columns
   are hidden from them. Without the script, or with reduced motion, the plain text stays.
   Widths are in em and the roll in %, so a resize mid-roll keeps the columns on the glyphs; when the roll
   ends the plain text comes back. The look (mask height, column stack) is CSS in the global-reach embed:
   each digit's width is --odometer-w on [data-odometer-digit], each column rests at --odometer-y on
   [data-odometer-column]. */
import { animate, inView } from "motion";
import { EASE } from "./motion.js";
import { release, setup } from "./setup.js";

const SELECTOR = "[data-odometer]";
// Position n (0 to 19) of the two-turn column.
const y = (n) => `-${n * 5}%`;
const at = (n) => `translateY(${y(n)})`;

export function buildOdometer(el) {
  const text = el.textContent.trim();
  if (!/\d/.test(text)) return [];
  el.setAttribute("data-odometer-ready", "");
  // Each character's advance in the plain text (letter-spacing included), so the columns sit exactly where the
  // static glyphs did: no gaps, no shift.
  const node = el.firstChild;
  const range = document.createRange();
  const lefts = [];
  if (node?.nodeType === 3) {
    const offset = node.textContent.indexOf(text);
    for (let i = 0; i <= text.length; i++) {
      range.setStart(node, offset + Math.min(i, text.length - 1));
      range.setEnd(node, offset + Math.min(i, text.length - 1) + 1);
      const r = range.getBoundingClientRect();
      lefts.push(i < text.length ? r.left : r.right);
    }
  }
  const size = parseFloat(getComputedStyle(el).fontSize) || 16;
  const advance = (i) => (lefts.length ? (lefts[i + 1] - lefts[i]) / size : 0);
  el.textContent = "";
  // The figure as text for screen readers (aria-label is not read on a paragraph); the columns are hidden.
  const label = document.createElement("span");
  label.className = "odometer_label";
  label.setAttribute("data-odometer-label", "");
  label.textContent = text;
  el.append(label);
  const columns = [];
  [...text].forEach((char, index) => {
    const part = document.createElement("span");
    part.setAttribute("aria-hidden", "true");
    if (/\d/.test(char)) {
      part.className = "odometer_digit";
      part.setAttribute("data-odometer-digit", "");
      const w = advance(index);
      if (w > 0) part.style.setProperty("--odometer-w", `${w}em`);
      const column = document.createElement("span");
      column.className = "odometer_column";
      column.setAttribute("data-odometer-column", "");
      column.textContent = "01234567890123456789"; // two turns: every digit rolls a full cycle
      column.dataset.digit = char;
      column.style.setProperty("--odometer-y", y(Number(char) + 10));
      part.append(column);
      columns.push(column);
    } else {
      part.className = "odometer_sign";
      part.setAttribute("data-odometer-sign", "");
      part.textContent = char;
    }
    el.append(part);
  });
  return columns;
}

export function initCounters(root = document) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  // Measure the glyphs in the web font, not a fallback.
  const fonts = document.fonts?.ready ?? Promise.resolve();
  return fonts.then(() => {
    if (!matchMedia("(prefers-reduced-motion: reduce)").matches) build(root);
  });
}

function build(root) {
  for (const el of root.querySelectorAll(SELECTOR)) setup("odometer", el, ({ keep }) => roll(el, keep));
}

function roll(el, keep) {
  const text = el.textContent.trim();
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  const stopMotion = () => { if (still.matches) release(el, "odometer"); };
  still.addEventListener("change", stopMotion);
  keep(() => still.removeEventListener("change", stopMotion));
  const columns = buildOdometer(el);
  if (!columns.length) return;
  keep(() => {
    el.textContent = text;
    el.removeAttribute("data-odometer-ready");
  });
  const stop = keep(inView(
    el,
    () => {
      stop();
      // Right to left, as an odometer: the last digit starts first. Each rolls up from 0 through a
      // full turn and lands on its digit, so a 0 visibly rolls too.
      const rolls = columns.map((column, i) =>
        keep(animate(
          column,
          { transform: [at(0), at(Number(column.dataset.digit) + 10)] },
          { duration: 1.2, ease: EASE, delay: 0.2 + (columns.length - 1 - i) * 0.06 },
        )),
      );
      Promise.all(rolls).then(() => { el.textContent = text; });
    },
    { amount: 0.6 },
  ));
}
