import { beforeEach, describe, expect, it, vi } from "vitest";
import { stubBrowser } from "./test-setup.js";
import { buildOdometer, initCounters } from "./counters.js";
import { initAccordions } from "./accordions.js";
import { initNav } from "./nav.js";
import { initTestimonials } from "./testimonials.js";
import { initSectors } from "./sectors.js";
import { initFooterYear } from "./footer-year.js";
import { contactHref, initContactLinks } from "./contact-links.js";
import { initHeroVideo } from "./hero-video.js";
import { initCoverImages } from "./cover-images.js";
import { initFolderCards } from "./folder-cards.js";
import { initGlobalReachField } from "./global-reach-field.js";
import { initInView } from "./in-view.js";
import { groupItems } from "./reveal.js";
import { EASE, EASE_EVEN, token } from "./motion.js";
import { lazy, modules } from "./index.js";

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
    expect(columns[0].style.getPropertyValue("--odometer-y")).toBe("-55%");
    expect(columns[0].hasAttribute("data-odometer-column")).toBe(true);
    expect(el.querySelector("[data-odometer-sign]").textContent).toBe("+");
    expect(el.querySelector("[data-odometer-label]").textContent).toBe("100+");
    expect([...el.children].filter((c) => c.getAttribute("aria-hidden") === "true")).toHaveLength(4);
  });

  it("starts once and leaves the text alone under reduced motion", async () => {
    document.body.innerHTML = '<p data-odometer>11</p>';
    await initCounters();
    await initCounters();
    expect(document.querySelectorAll("[data-odometer-column]")).toHaveLength(2);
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

  it("folds answers and opens one on click", () => {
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
    document.body.innerHTML = `<div data-carousel><div data-carousel-track>
      <div data-carousel-item></div><div data-carousel-item></div></div>
      <button data-carousel-prev></button><button data-carousel-next></button></div>
      <div data-sectors><div data-sector><button data-sector-toggle></button><div data-sector-content></div></div>
      <div data-sector><button data-sector-toggle></button><div data-sector-content></div></div></div>`;
    Element.prototype.scrollTo ||= function () {};
    initTestimonials();
    initTestimonials();
    initSectors();
    expect(document.querySelector("[data-carousel]").hasAttribute("data-carousel-ready")).toBe(true);
    expect(document.querySelector("[data-sectors]").hasAttribute("data-sectors-ready")).toBe(true);
    expect(document.querySelectorAll("[data-carousel-item]")[0].getAttribute("aria-label")).toBe("1 of 2");
    expect(document.querySelector("[data-carousel-prev]").getAttribute("aria-disabled")).toBe("true");
  });

  it("marks the testimonials as an APG carousel: a labelled carousel region of slide groups", () => {
    document.body.innerHTML = `<section data-carousel><button data-carousel-prev></button><button data-carousel-next></button>
      <div role="region" aria-label="Testimonials" tabindex="0" data-carousel-track>
      <div data-carousel-item></div><div data-carousel-item></div><div data-carousel-item></div></div></section>`;
    Element.prototype.scrollTo ||= function () {};
    initTestimonials();
    const region = document.querySelector("[data-carousel-track]");
    expect(region.getAttribute("role")).toBe("region");
    expect(region.getAttribute("aria-roledescription")).toBe("carousel");
    expect(region.getAttribute("aria-label")).toBe("Testimonials");
    expect(document.querySelector("[data-carousel]").hasAttribute("role")).toBe(false);
    const slides = [...document.querySelectorAll("[data-carousel-item]")];
    expect(slides.map((s) => s.getAttribute("role"))).toEqual(["group", "group", "group"]);
    expect(slides.map((s) => s.getAttribute("aria-roledescription"))).toEqual(["slide", "slide", "slide"]);
    expect(slides.map((s) => s.getAttribute("aria-label"))).toEqual(["1 of 3", "2 of 3", "3 of 3"]);
  });

  it("opens the first sector and moves focus with arrow keys", () => {
    document.body.innerHTML = `<div data-sectors>${[1, 2, 3].map(() =>
      '<div data-sector><button data-sector-toggle></button><div data-sector-content><a href="#">x</a></div></div>').join("")}</div>`;
    initSectors();
    const panels = document.querySelectorAll("[data-sector]");
    const toggles = document.querySelectorAll("[data-sector-toggle]");
    expect(panels[0].dataset.open).toBe("true");
    expect(panels[1].querySelector("[data-sector-content]").inert).toBe(true);
    toggles[1].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    expect(document.activeElement).toBe(toggles[2]);
    toggles[2].click();
    expect(panels[2].dataset.open).toBe("true");
    expect(panels[0].dataset.open).toBe("false");
  });

  it("numbers the folder cards with --i and --n, collection items included", () => {
    document.body.innerHTML = `<div data-stack><div class="w-dyn-list"><div class="w-dyn-items">
      <div class="w-dyn-item" data-stack-item></div><div class="w-dyn-item" data-stack-item></div><div class="w-dyn-item" data-stack-item></div>
      </div></div></div>`;
    initFolderCards();
    initFolderCards();
    const cards = document.querySelectorAll("[data-stack-item]");
    expect([...cards].map((c) => c.style.getPropertyValue("--i"))).toEqual(["0", "1", "2"]);
    expect(cards[2].style.getPropertyValue("--n")).toBe("3");
    expect(document.querySelector("[data-stack]").hasAttribute("data-stack-ready")).toBe(true);
  });

  it("starts the field only with a fine pointer and no reduced motion", () => {
    const markup = '<section data-field><div data-field-cell><img data-field-image src="a.png"></div></section>';
    document.body.innerHTML = markup;
    stubBrowser({ reduced: true });
    initGlobalReachField();
    expect(document.querySelector("[data-field]").hasAttribute("data-field-ready")).toBe(false);
    stubBrowser();
    initGlobalReachField();
    expect(document.querySelector("[data-field]").hasAttribute("data-field-ready")).toBe(true);
  });

  it("writes the current year", () => {
    document.body.innerHTML = "<span data-year>2025</span>";
    initFooterYear();
    expect(document.querySelector("span").textContent).toBe(String(new Date().getFullYear()));
  });

  it("stops the hero video under reduced motion", () => {
    stubBrowser({ reduced: true });
    document.body.innerHTML = '<video data-hero-video src="a.mp4"></video>';
    const v = document.querySelector("video");
    v.pause = vi.fn();
    v.load = vi.fn();
    initHeroVideo();
    expect(v.hasAttribute("src")).toBe(false);
  });

  it("marks watched elements only by attribute", () => {
    document.body.innerHTML = '<div data-in-view-watch></div><div class="in-view"></div>';
    initInView();
    expect(document.querySelector("[data-in-view-watch]").hasAttribute("data-in-view-init")).toBe(true);
    expect(document.querySelector(".in-view").hasAttribute("data-in-view-init")).toBe(false);
  });
});

describe("cover images", () => {
  it("sizes a cover image to the width it is drawn at", () => {
    document.body.innerHTML = '<div class="hero-media"><img data-field-image srcset="a.webp 500w, b.webp 3024w" sizes="100vw"></div>';
    const img = document.querySelector("img");
    Object.defineProperty(img, "complete", { value: true });
    Object.defineProperty(img, "naturalWidth", { value: 3024 });
    Object.defineProperty(img, "naturalHeight", { value: 2016 });
    img.getBoundingClientRect = () => ({ width: 393, height: 800 });
    initCoverImages();
    expect(img.sizes).toBe("1200px");
  });

  it("leaves an image without srcset alone", () => {
    document.body.innerHTML = '<img data-cover-image src="a.webp" sizes="100vw">';
    initCoverImages();
    expect(document.querySelector("img").sizes).toBe("100vw");
  });
});

describe("motion helpers", () => {
  it("reads tokens in ms or s", () => {
    document.documentElement.style.setProperty("--a", "600ms");
    document.documentElement.style.setProperty("--b", "1.2s");
    expect(token("--a")).toBe(0.6);
    expect(token("--b")).toBe(1.2);
    expect(token("--missing", 0.3)).toBe(0.3);
    expect(EASE).toEqual([0.16, 1, 0.3, 1]);
    expect(EASE_EVEN).toEqual([0.5, 1, 0.89, 1]);
  });
});

describe("reveal", () => {
  it("takes group items from direct children or collection items", () => {
    document.body.innerHTML = `<div data-reveal="group"><p>a</p><div class="w-dyn-list"><div class="w-dyn-items">
      <div class="w-dyn-item">b</div><div class="w-dyn-item w-condition-invisible">c</div></div></div></div>`;
    const items = groupItems(document.querySelector("[data-reveal]"));
    expect(items.map((el) => el.textContent)).toEqual(["a", "b"]);
  });
});

describe("contact links", () => {
  it("turns the shown email or phone number into the link", () => {
    expect(contactHref(" contact@vantrapartners.com ")).toBe("mailto:contact@vantrapartners.com");
    expect(contactHref("+44 (0) 1423 802 178")).toBe("tel:+441423802178");
    expect(contactHref("01423 802178")).toBe("tel:01423802178");
    expect(contactHref("LinkedIn")).toBe(null);
    expect(contactHref("Email us")).toBe(null);
    expect(contactHref("2026")).toBe(null);
  });

  it("rewrites marked links only, and keeps other links as set", () => {
    document.body.innerHTML = `<a data-contact-link href="mailto:old@example.com"><span>new@vantrapartners.com</span></a>
      <a data-contact-link href="tel:+440000000"><div class="triangle"></div><div>+44 (0) 1423 802 178</div></a>
      <a data-contact-link href="https://www.linkedin.com/company/x">LinkedIn</a>
      <a href="mailto:keep@example.com">other@example.com</a>`;
    initContactLinks();
    initContactLinks();
    expect([...document.querySelectorAll("a")].map((a) => a.getAttribute("href"))).toEqual([
      "mailto:new@vantrapartners.com", "tel:+441423802178", "https://www.linkedin.com/company/x", "mailto:keep@example.com",
    ]);
  });
});

describe("lazy modules", () => {
  it("loads a module only when its hook is on the page", async () => {
    const init = vi.fn();
    const load = vi.fn(async () => init);
    const start = lazy("[data-x]", load);
    await start();
    expect(load).not.toHaveBeenCalled();
    document.body.innerHTML = "<div data-x></div>";
    await start();
    expect(init).toHaveBeenCalledWith(document);
  });

  it("tells the loader at once when nothing is revealed", async () => {
    const ready = vi.fn();
    document.documentElement.dataset.projectNamespace = "vantra";
    window.vantra = { boot: { ready } };
    await modules.find((m) => m.name === "reveal").init();
    expect(ready).toHaveBeenCalledOnce();
    delete window.vantra;
  });
});
