import { beforeEach, describe, expect, it, vi } from "vitest";
import { stubBrowser } from "./test-setup.js";

const { splitText } = vi.hoisted(() => ({ splitText: vi.fn() }));
vi.mock("./split-text.js", () => ({ splitText }));

beforeEach(() => {
  vi.resetModules();
  splitText.mockClear();
  stubBrowser();
});

describe("reveal", () => {
  it("splits only contract headings and leaves opted-out ones", async () => {
    document.body.innerHTML = `<h1 data-heading-reveal="hero">Hero</h1><h2 data-heading-reveal>Two</h2>
      <h2 data-heading-reveal="off">Off</h2><h2 data-heading-reveal="False">Title with Reveal off</h2>
      <h2 data-heading-reveal="True">On</h2><h2 class="title_text">Old</h2>`;
    const { initReveal } = await import("./reveal.js");
    await initReveal();
    expect(splitText.mock.calls.map(([el]) => el.textContent)).toEqual(["Hero", "Two", "On"]);
  });

  it("hides the hero heading's words in the frame they are split", async () => {
    splitText.mockImplementation((el, done) => {
      el.innerHTML = "<span>a</span><span>b</span>";
      done({ words: [...el.children] });
    });
    document.body.innerHTML = '<h1 data-heading-reveal="hero">a b</h1>';
    const { initReveal } = await import("./reveal.js");
    await initReveal();
    const [word] = document.querySelectorAll("h1 span");
    expect(word.hasAttribute("data-reveal-start")).toBe(true);
    expect(word.style.getPropertyValue("--reveal-transform")).toBe("translateY(130%)");
  });

  it("hides items and group items until they come into view, never class-only elements", async () => {
    document.body.innerHTML = `<p data-reveal>a</p><div data-reveal="group"><p>b</p><p>c</p></div>
      <p data-reveal="off">d</p><div class="w-condition-invisible"><p data-reveal>e</p></div><p class="tagline">f</p>`;
    const { initReveal } = await import("./reveal.js");
    await initReveal();
    const hidden = [...document.querySelectorAll("p")].filter((p) => p.style.getPropertyValue("--reveal-opacity") === "0").map((p) => p.textContent);
    expect(hidden).toEqual(["a", "b", "c"]);
    expect(splitText).not.toHaveBeenCalled();
  });

  // Splits as motion-plus does: words hidden from assistive tech, each with a label span; re-splits on demand.
  const splitLikeMotion = () => splitText.mockImplementation((el, done) => {
    const original = [...el.childNodes];
    const text = el.textContent;
    const draw = () => {
      el.innerHTML = text.split(/\s+/).filter(Boolean)
        .map((word) => `<span data-split-label="${word}"></span><span aria-hidden="true">${word}</span>`).join(" ");
      done({ words: [...el.querySelectorAll("[aria-hidden]")] });
    };
    draw();
    return { resplit: draw, revert: () => el.replaceChildren(...original) };
  });

  it("names each split heading with its own text and keeps the name through a re-split", async () => {
    splitLikeMotion();
    document.body.innerHTML = `<h1 data-heading-reveal="hero">Senior hires<br>across &amp; beyond</h1>
      <h2 data-heading-reveal>Brief\u00adus</h2><h2 data-heading-reveal="off">Off</h2>`;
    const { initReveal } = await import("./reveal.js");
    await initReveal();
    const [hero, two, off] = document.querySelectorAll("h1, h2");
    expect(hero.getAttribute("aria-label")).toBe("Senior hires across & beyond");
    expect(two.getAttribute("aria-label")).toBe("Briefus");
    expect(off.hasAttribute("aria-label")).toBe(false);
    for (const { value } of splitText.mock.results) value.resplit();
    expect(hero.getAttribute("aria-label")).toBe("Senior hires across & beyond");
    expect(hero.querySelector("[aria-hidden]")).not.toBeNull();
  });

  it("keeps an author's name and removes only its own on revert", async () => {
    splitLikeMotion();
    document.body.innerHTML = `<h2 data-heading-reveal aria-label="Set by hand">Two words</h2>
      <h2 data-heading-reveal aria-labelledby="x">Named elsewhere</h2><h2 data-heading-reveal>Plain heading</h2>`;
    const { initReveal } = await import("./reveal.js");
    const { release } = await import("./setup.js");
    await initReveal();
    const [byHand, labelled, plain] = document.querySelectorAll("h2");
    expect(byHand.getAttribute("aria-label")).toBe("Set by hand");
    expect(labelled.hasAttribute("aria-label")).toBe(false);
    expect(plain.getAttribute("aria-label")).toBe("Plain heading");
    release(document, "reveal");
    expect(byHand.getAttribute("aria-label")).toBe("Set by hand");
    expect(plain.hasAttribute("aria-label")).toBe(false);
    expect(plain.innerHTML).toBe("Plain heading");
  });

  it("hides nothing under reduced motion", async () => {
    stubBrowser({ reduced: true });
    document.body.innerHTML = '<p data-reveal>a</p><h1 data-heading-reveal="hero">b</h1>';
    const { initReveal } = await import("./reveal.js");
    await initReveal();
    expect(document.querySelector("p").hasAttribute("data-reveal-start")).toBe(false);
    expect(splitText).not.toHaveBeenCalled();
  });
});
