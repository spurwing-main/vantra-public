/* Figures ([data-odometer], or the Global reach figures): each digit rolls in its own column, up from 0
   through a full turn to its value (so a 0 rolls too), right to left, once when the figure comes on screen (0.2s in, as its fade starts), 60ms apart, 1.2s, eased out. Signs such as "+"
   stay still. The columns are built resting on the final digits, so the figure reads right before and
   if the roll never runs; screen readers get the figure as one visually hidden text and the columns
   are hidden from them. Without the script, or with reduced motion, the plain text stays.
   The look (mask height, column stack) is CSS in the global-reach embed. */
import { animate, inView } from "motion";

const SELECTOR = "[data-odometer], .global-reach .stat_number";
const EASE = [0.16, 1, 0.3, 1]; // --ease-out
// Position n (0 to 19) of the two-turn column.
const at = (n) => `translateY(-${n * 5}%)`;

export function buildOdometer(el) {
  const text = el.textContent.trim();
  if (!/\d/.test(text)) return [];
  el.setAttribute("data-odometer-ready", "");
  el.textContent = "";
  // The figure as text for screen readers (aria-label is not read on a paragraph); the columns are hidden.
  const label = document.createElement("span");
  label.className = "odometer_label";
  label.textContent = text;
  el.append(label);
  const columns = [];
  for (const char of text) {
    const part = document.createElement("span");
    part.setAttribute("aria-hidden", "true");
    if (/\d/.test(char)) {
      part.className = "odometer_digit";
      const column = document.createElement("span");
      column.className = "odometer_column";
      column.textContent = "01234567890123456789"; // two turns: every digit rolls a full cycle
      column.dataset.digit = char;
      column.style.transform = at(Number(char) + 10);
      part.append(column);
      columns.push(column);
    } else {
      part.className = "odometer_sign";
      part.textContent = char;
    }
    el.append(part);
  }
  return columns;
}

export function initCounters(root = document) {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  for (const el of root.querySelectorAll(SELECTOR)) {
    if (el.hasAttribute("data-odometer-ready")) continue;
    const columns = buildOdometer(el);
    if (!columns.length) continue;
    const stop = inView(
      el,
      () => {
        stop();
        // Right to left, as an odometer: the last digit starts first. Each rolls up from 0 through a
        // full turn and lands on its digit, so a 0 visibly rolls too.
        columns.forEach((column, i) =>
          animate(
            column,
            { transform: [at(0), at(Number(column.dataset.digit) + 10)] },
            { duration: 1.2, ease: EASE, delay: 0.2 + (columns.length - 1 - i) * 0.06 },
          ),
        );
      },
      { amount: 0.6 },
    );
  }
}
