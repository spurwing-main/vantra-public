/* Folder cards ([data-stack] list, [data-stack-item] cards): each card gets --i (its place, from 0) and
   --n (the number of cards) for the CSS. The stack's height from the first card's top to the lowest card's bottom
   goes on the list (--fc-span); the CSS lifts the stack's start so the tallest card fits on a screen with Safari's
   toolbar shown (100svh), keeping the drawn overlaps. Each card also gets the next card's real sticky top
   (--fc-next-top) for its settle-back, and margins (--fc-margin-top, --fc-margin-bottom) so the stack leaves as one.
   Every length is written in whole pixels: Safari snaps a stuck card to whole pixels while scrolling, and a
   fraction left over made the cards shake a pixel or more each frame (WebKit 320439).
   Runs again only when the cards or the stack's place change: Safari's toolbar showing or hiding while scrolling
   changes neither, so nothing moves mid-scroll. */
import { setup } from "./setup.js";

const topOf = (card) => parseFloat(getComputedStyle(card).top);
const px = (n) => `${Math.round(n)}px`;

function measure(list, cards) {
  let tops = cards.map(topOf);
  const span = Math.max(...cards.map((card, i) => tops[i] - tops[0] + card.offsetHeight));
  list.style.setProperty("--fc-span", px(span));
  cards.forEach((card, i) => {
    if (cards[i + 1]) card.style.setProperty("--fc-next-top", px(topOf(cards[i + 1])));
  });
  // Leave as one: each card's margin box ends where the lowest card ends (its bottom margin is the distance to that
  // card's bottom, cards may differ in height; cancelled by the next card's negative top margin), so all reach the
  // list's end together.
  const sticky = getComputedStyle(cards[0]).position === "sticky";
  tops = cards.map(topOf);
  const ends = cards.map((card, i) => tops[i] + card.offsetHeight);
  const last = Math.max(...ends);
  cards.forEach((card, i) => {
    const after = sticky ? last - ends[i] : 0;
    const before = sticky && i ? last - ends[i - 1] : 0;
    if (Math.round(after)) card.style.setProperty("--fc-margin-bottom", px(after));
    else card.style.removeProperty("--fc-margin-bottom");
    if (Math.round(before)) card.style.setProperty("--fc-margin-top", px(-before));
    else card.style.removeProperty("--fc-margin-top");
  });
}

export function initFolderCards(root = document) {
  for (const list of root.querySelectorAll("[data-stack]")) {
    const cards = [...list.querySelectorAll("[data-stack-item]")];
    if (!cards.length) continue;
    setup("stack", list, ({ signal, keep }) => {
      list.setAttribute("data-stack-ready", "");
      cards.forEach((card, i) => {
        card.style.setProperty("--i", String(i));
        card.style.setProperty("--n", String(cards.length));
      });
      let width = 0;
      let first = 0;
      const update = () => {
        measure(list, cards);
        width = innerWidth;
        first = topOf(cards[0]);
      };
      update();
      const observer = keep(new ResizeObserver(update));
      for (const card of cards) observer.observe(card);
      // A resize from Safari's toolbar leaves the width and the stack's start as they were: skip it.
      addEventListener("resize", () => {
        if (innerWidth !== width || topOf(cards[0]) !== first) update();
      }, { signal });
      keep(() => {
        list.removeAttribute("data-stack-ready");
        list.style.removeProperty("--fc-span");
      });
    });
  }
}
