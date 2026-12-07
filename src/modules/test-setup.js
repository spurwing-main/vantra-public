import { vi } from "vitest";

// jsdom lacks these browser APIs; modules only need them to exist.
export function stubBrowser({ reduced = false } = {}) {
  window.matchMedia = vi.fn((query) => ({
    matches: query.includes("reduce") ? reduced : query.includes("no-preference") ? !reduced : false,
    addEventListener() {},
    removeEventListener() {},
  }));
  globalThis.matchMedia = window.matchMedia;
  for (const name of ["IntersectionObserver", "ResizeObserver"]) {
    globalThis[name] = window[name] = class {
      observe() {}
      unobserve() {}
      disconnect() {}
    };
  }
  window.HTMLElement.prototype.getAnimations ||= () => [];
  window.Range.prototype.getBoundingClientRect ||= () => ({ left: 0, right: 0, top: 0, bottom: 0, width: 0, height: 0 });
}
