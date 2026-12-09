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

  it("hides nothing under reduced motion", async () => {
    stubBrowser({ reduced: true });
    document.body.innerHTML = '<p data-reveal>a</p><h1 data-heading-reveal="hero">b</h1>';
    const { initReveal } = await import("./reveal.js");
    await initReveal();
    expect(document.querySelector("p").hasAttribute("data-reveal-start")).toBe(false);
    expect(splitText).not.toHaveBeenCalled();
  });
});
