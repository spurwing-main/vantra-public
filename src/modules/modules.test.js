import { beforeEach, describe, expect, it, vi } from "vitest";
import { stubBrowser } from "./test-setup.js";
import { buildOdometer, initCounters } from "./counters.js";
import { initAccordions } from "./accordions.js";
import { initNav } from "./nav.js";
import { initTestimonials } from "./testimonials.js";
import { initSectors } from "./sectors.js";
import { initFooterYear } from "./footer-year.js";
import { initHeroVideo } from "./hero-video.js";

beforeEach(() => {
  document.body.innerHTML = "";
  stubBrowser();
});

describe("counters", () => {
  it("builds one rolling column per digit, resting on the final digits", () => {
    document.body.innerHTML = '<p data-odometer>100+</p>';
    const el = document.querySelector("p");
    const columns = buildOdometer(el);
    expect(columns.map((c) => c.dataset.digit)).toEqual(["1", "0", "0"]);
    expect(columns[0].style.transform).toBe("translateY(-55%)");
    expect(el.querySelector(".odometer_sign").textContent).toBe("+");
    expect(el.querySelector(".odometer_label").textContent).toBe("100+");
    expect([...el.children].filter((c) => c.getAttribute("aria-hidden") === "true")).toHaveLength(4);
  });

  it("starts once and leaves the text alone under reduced motion", async () => {
    document.body.innerHTML = '<p data-odometer>11</p>';
    await initCounters();
    await initCounters();
    expect(document.querySelectorAll(".odometer_column")).toHaveLength(2);
    document.body.innerHTML = '<p data-odometer>5</p>';
    stubBrowser({ reduced: true });
    await initCounters();
    expect(document.querySelector("p").textContent).toBe("5");
  });
});

describe("accordions", () => {
  const markup = `<div data-accordion="component" data-accordion-close-others="True">
    ${[1, 2].map((n) => `<div data-accordion="item"><button data-accordion="trigger">Q${n}</button>
      <div data-accordion="content"><div><p>A${n}</p></div></div></div>`).join("")}</div>`;

  it("closes answers until found and opens one on click", () => {
    document.body.innerHTML = markup;
    initAccordions();
    const [a, b] = document.querySelectorAll('[data-accordion="trigger"]');
    expect(a.getAttribute("aria-expanded")).toBe("false");
    b.click();
    expect(b.getAttribute("aria-expanded")).toBe("true");
    a.click();
    expect(a.getAttribute("aria-expanded")).toBe("true");
    expect(b.getAttribute("aria-expanded")).toBe("false");
  });

  it("is idempotent", () => {
    document.body.innerHTML = markup;
    initAccordions();
    initAccordions();
    const b = document.querySelectorAll('[data-accordion="trigger"]')[1];
    b.click();
    expect(b.getAttribute("aria-expanded")).toBe("true");
  });
});

describe("nav", () => {
  it("opens and closes the phone menu with the toggle", () => {
    document.body.innerHTML = `<nav data-nav class="nav"><div data-nav-menu id="m"><div>
      <div data-nav-group><button data-nav-trigger>Sectors</button><div data-nav-panel><div><a href="/a">A</a></div></div></div>
      </div></div><button data-nav-toggle>Menu</button></nav>`;
    initNav();
    initNav();
    const toggle = document.querySelector("[data-nav-toggle]");
    toggle.click();
    expect(document.querySelector("nav").dataset.menuOpen).toBe("true");
    toggle.click();
    expect(document.querySelector("nav").dataset.menuOpen).toBe("false");
  });
});

describe("small modules", () => {
  it("testimonials and sectors mark themselves ready once", () => {
    document.body.innerHTML = `<div class="testimonials"><div class="testimonials_track">
      <div class="testimonial-card"></div><div class="testimonial-card"></div></div>
      <button data-carousel-prev></button><button data-carousel-next></button></div>
      <div class="sectors_list"><div class="sector-panel"><button class="sector-panel_toggle"></button></div></div>`;
    Element.prototype.scrollTo ||= function () {};
    initTestimonials();
    initSectors();
    expect(document.querySelector(".testimonials").hasAttribute("data-ready")).toBe(true);
    expect(document.querySelector(".sectors_list").hasAttribute("data-ready")).toBe(true);
    expect(document.querySelectorAll(".testimonial-card")[0].getAttribute("aria-label")).toBe("1 of 2");
  });

  it("writes the current year", () => {
    document.body.innerHTML = "<span data-year>2025</span>";
    initFooterYear();
    expect(document.querySelector("span").textContent).toBe(String(new Date().getFullYear()));
  });

  it("stops the hero video under reduced motion", () => {
    stubBrowser({ reduced: true });
    document.body.innerHTML = '<video class="hero_video" src="a.mp4"></video>';
    const v = document.querySelector("video");
    v.pause = vi.fn();
    v.load = vi.fn();
    initHeroVideo();
    expect(v.hasAttribute("src")).toBe(false);
  });
});
