import { beforeEach, describe, expect, it } from "vitest";
import { stubBrowser } from "./test-setup.js";
import { enoughInView, initAccordions } from "./accordions.js";
import { initGlobalReachField } from "./global-reach-field.js";
import { initTestimonials } from "./testimonials.js";
import { initNav } from "./nav.js";
import { release } from "./setup.js";

const steps = `<section data-steps><div><img data-step-media></div>
  <div data-accordion-open-first><div data-accordion="component" data-accordion-close-others="true">
  ${[1, 2].map(i => `<div data-accordion="item"><button data-accordion="trigger">${i}</button>
    <div data-accordion="content"><div>Answer ${i}<a href="/a">Details</a><img data-step-image src="${i}.jpg"></div></div></div>`).join("")}
  </div></div></section>`;

beforeEach(() => { document.body.innerHTML = ""; stubBrowser(); });

describe("Home audit regressions", () => {
  it("keeps image steps exclusive even when a newly added list permits several answers", () => {
    document.body.innerHTML = steps.replace('data-accordion-close-others="true"', 'data-accordion-close-others="false"');
    initAccordions();
    const [first, second] = document.querySelectorAll('[data-accordion="trigger"]');
    second.click();
    expect([first, second].map(el => el.getAttribute("aria-expanded"))).toEqual(["false", "true"]);
    expect(document.querySelector('[data-step-shown="now"]').getAttribute("src")).toBe("2.jpg");
  });

  it("preserves multiple-answer behaviour for standalone lists", () => {
    document.body.innerHTML = steps.replace("data-steps", "").replace('data-accordion-close-others="true"', 'data-accordion-close-others="false"');
    initAccordions();
    const triggers = [...document.querySelectorAll('[data-accordion="trigger"]')];
    triggers[1].click();
    expect(triggers.map(el => el.getAttribute("aria-expanded"))).toEqual(["true", "true"]);
  });

  it("releases an open phone menu without leaving a scroll lock or inert content, then restarts", () => {
    document.body.innerHTML = '<nav data-nav><div data-nav-menu id="menu"><div><a href="/about">About</a></div></div><button data-nav-toggle>Menu</button></nav>';
    const nav = document.querySelector("nav"), toggle = nav.querySelector("button"), links = nav.querySelector('[data-nav-menu] > div');
    initNav();
    toggle.click();
    expect(nav.dataset.menuOpen).toBe("true");
    release(nav);
    expect(nav.dataset.menuOpen).toBe("false");
    expect(toggle.getAttribute("aria-expanded")).toBe("false");
    expect(links.inert).toBe(false);
    initNav();
    toggle.click();
    expect(nav.dataset.menuOpen).toBe("true");
    release(nav);
  });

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

describe("Step timer runs only while the steps are in view (Tim, 9 December)", () => {
  const observe = () => {
    const seen = [];
    globalThis.IntersectionObserver = window.IntersectionObserver = class {
      constructor(callback, options) { this.callback = callback; this.options = options; }
      observe(target) { seen.push({ target, fire: (entry) => this.callback([{ target, ...entry }]), options: this.options }); }
      unobserve() {}
      disconnect() {}
    };
    return seen;
  };
  const view = (ratio, height = 400 * ratio) => ({ isIntersecting: ratio > 0, intersectionRatio: ratio, intersectionRect: { height } });

  it("counts half the list, or half the screen for a tall list, as in view", () => {
    expect(enoughInView(view(0), 900)).toBe(false);
    expect(enoughInView(view(0.1, 40), 900)).toBe(false);
    expect(enoughInView(view(0.5, 200), 900)).toBe(true);
    expect(enoughInView(view(0.3, 500), 900)).toBe(true);
  });

  it("waits until the list is seen, pauses when it leaves and carries on when it is back", () => {
    const seen = observe();
    document.body.innerHTML = steps;
    initAccordions();
    const list = document.querySelector('[data-accordion="component"]');
    const watcher = seen.find((s) => s.target === list);
    expect(watcher).toBeTruthy();
    expect(list.hasAttribute("data-autoplay")).toBe(true);
    expect(list.hasAttribute("data-autoplay-paused")).toBe(true);
    watcher.fire(view(0.1));
    expect(list.hasAttribute("data-autoplay-paused")).toBe(true);
    watcher.fire(view(0.6));
    expect(list.hasAttribute("data-autoplay-paused")).toBe(false);
    watcher.fire(view(0));
    expect(list.hasAttribute("data-autoplay-paused")).toBe(true);
    watcher.fire(view(1));
    expect(list.hasAttribute("data-autoplay-paused")).toBe(false);
  });

  it("keeps it paused while in view if the pointer is over the section", () => {
    const seen = observe();
    document.body.innerHTML = steps;
    initAccordions();
    const list = document.querySelector('[data-accordion="component"]');
    const section = document.querySelector("[data-steps]");
    const enter = new Event("pointerenter"); enter.pointerType = "mouse";
    section.dispatchEvent(enter);
    seen.find((s) => s.target === list).fire(view(1));
    expect(list.hasAttribute("data-autoplay-paused")).toBe(true);
    section.dispatchEvent(new Event("pointerleave"));
    expect(list.hasAttribute("data-autoplay-paused")).toBe(false);
  });
});

describe("Field glow on a Hero (Pointer glow switch)", () => {
  const hero = (on) => `<section class="hero" data-field="${on}"><img class="hero_image" data-field-image src="a.png"><div class="container">Text</div></section>`;
  it("starts on a Hero with the switch on, the section being its own cell", () => {
    document.body.innerHTML = hero("True");
    initGlobalReachField();
    expect(document.querySelector("[data-field]").hasAttribute("data-field-ready")).toBe(true);
  });
  it("starts on Hero media inside a hero that is the pointer area", () => {
    document.body.innerHTML = '<section class="page-hero" data-field-area><div class="hero-media" data-field="True"><img class="hero-media_image" data-field-image src="a.png"></div><div class="page-hero_content">Text</div></section>';
    initGlobalReachField();
    expect(document.querySelector(".hero-media").hasAttribute("data-field-ready")).toBe(true);
    expect(document.querySelector(".page-hero").hasAttribute("data-field-ready")).toBe(false);
  });
  it("leaves a Hero with the switch off alone", () => {
    document.body.innerHTML = hero("False");
    initGlobalReachField();
    expect(document.querySelector("[data-field]").hasAttribute("data-field-ready")).toBe(false);
  });
});
