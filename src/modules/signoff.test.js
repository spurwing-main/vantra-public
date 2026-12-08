import { beforeEach, describe, expect, it } from "vitest";
import { stubBrowser } from "./test-setup.js";
import { initAccordions } from "./accordions.js";
import { initTestimonials } from "./testimonials.js";
import { release } from "./setup.js";

const steps = `<section data-steps><div><img data-step-media></div>
  <div data-accordion-open-first><div data-accordion="component" data-accordion-close-others="true">
  ${[1, 2].map(i => `<div data-accordion="item"><button data-accordion="trigger">${i}</button>
    <div data-accordion="content"><div>Answer ${i}<a href="/a">Details</a><img data-step-image src="${i}.jpg"></div></div></div>`).join("")}
  </div></div></section>`;

beforeEach(() => { document.body.innerHTML = ""; stubBrowser(); });

describe("Home audit regressions", () => {
  it("leaves a cleared quote slot safe with both controls disabled", () => {
    document.body.innerHTML = '<section data-carousel><div data-carousel-track></div><button data-carousel-prev>Previous</button><button data-carousel-next>Next</button></section>';
    expect(() => initTestimonials()).not.toThrow();
    expect([...document.querySelectorAll("button")].map(e => e.getAttribute("aria-disabled"))).toEqual(["true", "true"]);
  });

  it("restores step photos on release so a restart selects the right photo", () => {
    document.body.innerHTML = steps;
    const list = document.querySelector('[data-accordion="component"]');
    const image = list.querySelector('[src="2.jpg"]'), parent = image.parentNode;
    initAccordions();
    expect(parent.contains(image)).toBe(false);
    release(list);
    expect(image.parentNode).toBe(parent);
    initAccordions();
    document.querySelectorAll('[data-accordion="trigger"]')[1].click();
    expect(document.querySelector('[data-step-shown="now"]').getAttribute("src")).toBe("2.jpg");
  });

  it("restarts the current clock without closing its answer", () => {
    document.body.innerHTML = steps;
    initAccordions();
    const item = document.querySelector('[data-accordion="item"]');
    const clock = { animationName: "step-timer", currentTime: 3200 };
    item.getAnimations = () => [clock];
    item.querySelector("button").click();
    expect(clock.currentTime).toBe(0);
    expect(item.querySelector("button").getAttribute("aria-expanded")).toBe("true");
  });

  it("keeps folded answer text in markup while excluding its links from interaction", () => {
    document.body.innerHTML = steps;
    initAccordions();
    const closed = document.querySelectorAll('[data-accordion="content"] > div')[1];
    expect(closed.textContent).toContain("Answer 2");
    expect(closed.hasAttribute("hidden")).toBe(false);
    expect(closed.inert).toBe(true);
    document.querySelectorAll('[data-accordion="trigger"]')[1].click();
    expect(closed.inert).toBe(false);
  });

  it("stops a running step group when Reduce Motion is enabled", () => {
    document.body.innerHTML = steps;
    const media = new EventTarget(); media.matches = false;
    globalThis.matchMedia = () => media;
    initAccordions();
    const list = document.querySelector('[data-accordion="component"]');
    expect(list.hasAttribute("data-autoplay")).toBe(true);
    media.matches = true; media.dispatchEvent(new Event("change"));
    expect(list.hasAttribute("data-autoplay")).toBe(false);
  });
});
