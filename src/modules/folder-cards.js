/* Folder cards ([data-stack] list, [data-stack-item] cards): each card gets --i (its place, from 0) and
   --n (the number of cards) for the CSS. If the tallest card would not fit below its place in the stack,
   lift the stack's start (--fc-stack-top) so it does, keeping the drawn overlaps; and give each card the
   next card's real sticky top (--fc-next-top) for its settle-back, and margins so the stack leaves as one.
   Runs on resize only. */
const topOf = (card) => parseFloat(getComputedStyle(card).top);

function measure(list, cards) {
  list.style.removeProperty("--fc-stack-top");
  let tops = cards.map(topOf);
  const need = Math.max(...cards.map((card, i) => tops[i] + card.offsetHeight - (innerHeight - 16)));
  if (need > 0) list.style.setProperty("--fc-stack-top", `${tops[0] - need}px`);
  cards.forEach((card, i) => {
    if (cards[i + 1]) card.style.setProperty("--fc-next-top", getComputedStyle(cards[i + 1]).top);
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
    card.style.marginBottom = after ? `${after}px` : "";
    card.style.marginTop = before ? `${-before}px` : "";
  });
}

export function initFolderCards(root = document) {
  for (const list of root.querySelectorAll("[data-stack]:not([data-stack-ready])")) {
    list.setAttribute("data-stack-ready", "");
    const cards = [...list.querySelectorAll("[data-stack-item]")];
    if (!cards.length) continue;
    cards.forEach((card, i) => {
      card.style.setProperty("--i", String(i));
      card.style.setProperty("--n", String(cards.length));
    });
    measure(list, cards);
    const observer = new ResizeObserver(() => measure(list, cards));
    for (const card of cards) observer.observe(card);
    addEventListener("resize", () => measure(list, cards));
  }
}
