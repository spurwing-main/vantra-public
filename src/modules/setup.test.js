import { beforeEach, describe, expect, it, vi } from "vitest";
import { stubBrowser } from "./test-setup.js";
import { release, setup } from "./setup.js";
import { initSectors } from "./sectors.js";

beforeEach(() => {
  document.body.innerHTML = "";
  stubBrowser();
});

describe("setup", () => {
  it("binds once however often it is called, and abort releases everything", () => {
    const el = document.createElement("button");
    const click = vi.fn();
    const observer = { disconnect: vi.fn() };
    const animation = { stop: vi.fn() };
    const timer = vi.fn();
    const start = ({ signal, keep }) => {
      el.addEventListener("click", click, { signal });
      keep(observer);
      keep(animation);
      keep(timer);
    };
    setup("x", el, start);
    setup("x", el, start);
    el.click();
    expect(click).toHaveBeenCalledOnce();

    release(el, "x");
    el.click();
    expect(click).toHaveBeenCalledOnce();
    expect(observer.disconnect).toHaveBeenCalledOnce();
    expect(animation.stop).toHaveBeenCalledOnce();
    expect(timer).toHaveBeenCalledOnce();

    setup("x", el, start);
    el.click();
    expect(click).toHaveBeenCalledTimes(2);
  });

  it("releases what a failed start had bound, then passes the error on", () => {
    const el = document.createElement("div");
    const undo = vi.fn();
    expect(() => setup("x", el, ({ keep }) => {
      keep(undo);
      throw new Error("fault");
    })).toThrow("fault");
    expect(undo).toHaveBeenCalledOnce();
  });

  it("a module started twice handles each click once and stops on release", () => {
    document.body.innerHTML = `<div data-sectors>${[1, 2].map(() =>
      '<div data-sector><button data-sector-toggle></button><div data-sector-content></div></div>').join("")}</div>`;
    initSectors();
    initSectors();
    const list = document.querySelector("[data-sectors]");
    const [first, second] = document.querySelectorAll("[data-sector]");
    const toggles = document.querySelectorAll("[data-sector-toggle]");
    const focus = vi.spyOn(toggles[1], "focus");
    toggles[0].dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowRight" }));
    expect(focus).toHaveBeenCalledOnce();
    release(list);
    expect(list.hasAttribute("data-sectors-ready")).toBe(false);
    toggles[1].click();
    expect(second.dataset.open).toBe("false");
    expect(first.dataset.open).toBe("true");
  });
});
