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
}
