/* Testimonials carousel ([data-carousel], with [data-carousel-track], [data-carousel-item],
   [data-carousel-prev] and [data-carousel-next]): Previous and Next move one card; arrow keys do the same
   while the row has focus; a mouse drags the row and it settles on the nearest card.
   Nothing moves by itself. Reduced motion jumps instead of sliding.
   Opens on the middle card on desktop, so both arrows start blue; on phones (under 768px) on the first card
   with Previous disabled, as Paul drew it. */
import { setup } from "./setup.js";

const KEYS = { ArrowRight: 1, ArrowLeft: -1 };

export function initTestimonials(root = document) {
  for (const carousel of root.querySelectorAll("[data-carousel]")) {
    const track = carousel.querySelector("[data-carousel-track]");
    if (track) setup("carousel", carousel, ({ signal, keep }) => start(carousel, track, signal, keep));
  }
}

function start(carousel, track, signal, keep) {
  const prev = carousel.querySelector("[data-carousel-prev]");
  const next = carousel.querySelector("[data-carousel-next]");
  const cards = [...track.querySelectorAll("[data-carousel-item]")];
  const still = matchMedia("(prefers-reduced-motion: reduce)");
  if (cards.length < 2) carousel.setAttribute("data-single", "");
  if (!cards.length) {
    prev?.setAttribute("aria-disabled", "true");
    next?.setAttribute("aria-disabled", "true");
    keep(() => carousel.removeAttribute("data-single"));
    return;
  }
  // The APG carousel pattern: the labelled region is a "carousel", each card a "slide" group named "1 of 3".
  const region = [carousel, track].find((el) => el.getAttribute("role") === "region") || track;
  region.setAttribute("role", "region");
  region.setAttribute("aria-roledescription", "carousel");
  if (!region.hasAttribute("aria-label") && !region.hasAttribute("aria-labelledby")) region.setAttribute("aria-label", "Testimonials");
  cards.forEach((card, i) => {
    card.setAttribute("role", "group");
    card.setAttribute("aria-roledescription", "slide");
    card.setAttribute("aria-label", `${i + 1} of ${cards.length}`);
  });
  for (const img of track.querySelectorAll("img")) img.draggable = false;

  // The scroll position that centres a card in the row.
  const leftOf = (card) => {
    const r = card.getBoundingClientRect();
    const t = track.getBoundingClientRect();
    return track.scrollLeft + r.left - t.left - (t.width - r.width) / 2;
  };
  const current = () => {
    let best = 0;
    let distance = Infinity;
    cards.forEach((card, i) => {
      const d = Math.abs(leftOf(card) - track.scrollLeft);
      if (d < distance) {
        distance = d;
        best = i;
      }
    });
    return best;
  };
  const go = (index, instant) => {
    const i = Math.max(0, Math.min(cards.length - 1, index));
    track.scrollTo({ left: leftOf(cards[i]), behavior: instant || still.matches ? "instant" : "smooth" });
  };
  const sync = () => {
    const i = current();
    cards.forEach((card, j) => card.toggleAttribute("data-current", j === i));
    prev?.setAttribute("aria-disabled", String(i === 0));
    next?.setAttribute("aria-disabled", String(i === cards.length - 1));
  };

  prev?.addEventListener("click", () => {
    if (prev.getAttribute("aria-disabled") !== "true") go(current() - 1);
  }, { signal });
  next?.addEventListener("click", () => {
    if (next.getAttribute("aria-disabled") !== "true") go(current() + 1);
  }, { signal });
  // Left and Right arrow keys move one card while the row or either arrow has focus.
  for (const el of [track, prev, next]) {
    el?.addEventListener("keydown", (event) => {
      const step = KEYS[event.key];
      if (!step) return;
      event.preventDefault();
      go(current() + step);
    }, { signal });
  }

  let drag = null;
  let moved = false;
  let timer;
  const rest = () => {
    sync();
    if (!drag) carousel.removeAttribute("data-dragging");
  };
  track.addEventListener("scroll", () => {
    clearTimeout(timer);
    timer = setTimeout(rest, 80);
  }, { passive: true, signal });

  // Drag with a mouse: the row follows the pointer; on release it settles on the nearest card,
  // or the next one in the drag's direction after a short flick. A drag never counts as a click.
  track.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse" || event.button !== 0 || cards.length < 2) return;
    drag = { x: event.clientX, left: track.scrollLeft, from: current(), id: event.pointerId };
    moved = false;
  }, { signal });
  track.addEventListener("pointermove", (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    if (!moved && Math.abs(dx) < 5) return;
    if (!moved) {
      moved = true;
      carousel.setAttribute("data-dragging", "");
      track.setPointerCapture(drag.id);
    }
    track.scrollLeft = drag.left - dx;
  }, { signal });
  const end = (event) => {
    if (!drag || event.pointerId !== drag.id) return;
    const dx = event.clientX - drag.x;
    const start = drag.from;
    drag = null;
    if (!moved) return;
    let to = current();
    if (to === start && Math.abs(dx) > 40) to = start + (dx < 0 ? 1 : -1);
    go(to);
    clearTimeout(timer);
    timer = setTimeout(rest, 400);
  };
  track.addEventListener("pointerup", end, { signal });
  track.addEventListener("pointercancel", end, { signal });
  track.addEventListener("click", (event) => {
    if (!moved) return;
    event.preventDefault();
    event.stopPropagation();
    moved = false;
  }, { capture: true, signal });

  go(matchMedia("(max-width: 767px)").matches ? 0 : Math.floor((cards.length - 1) / 2), true);
  sync();
  carousel.setAttribute("data-carousel-ready", "");
  keep(() => {
    clearTimeout(timer);
    carousel.removeAttribute("data-carousel-ready");
    carousel.removeAttribute("data-dragging");
  });
}
