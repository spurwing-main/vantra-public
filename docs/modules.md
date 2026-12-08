# Site modules

Keep one independent behaviour per file. Export its start function:

```js
// src/modules/example.js
import { setup } from "./setup.js";

export function initExample(root = document) {
  for (const element of root.querySelectorAll("[data-example]")) {
    setup("example", element, ({ signal, keep }) => {
      element.addEventListener("click", onClick, { signal });
      keep(new ResizeObserver(onResize)).observe(element);
    });
  }
}
```

`setup` binds a part once, however often it is called. Listeners take the
signal; `keep()` releases observers, timers (pass a function), Motion animations
and `inView` stops. `release(element, "example")` stops it.

Add it to the modules array in `src/modules/index.js`. A module that only some
pages need loads on demand, when its hook is on the page:
`{ name: "example", init: lazy("[data-example]", async () => (await import("./example.js")).initExample) }`.
Shared motion tokens, eases and helpers are in `src/modules/motion.js`.

Home behaviour checks (8 December): an active step click resets its CSS clock;
release restores moved step photos and leaves answers expanded and interactive.
Closed answers stay in the markup and are inert while folded. Empty testimonial
lists disable both controls without starting a carousel.

Turning Reduce Motion on in an open page removes step autoplay, cancels reveals
back to their visible still state and restores counters to plain text. Reveal
teardown uses cancellation: stopping an animation can commit an invisible or
partly transformed frame. Check this transition in a browser, not only the
observer-stubbed unit suite.

- Array order sets start-call order.
- Returned startup promises settle before the module-ready marker; each module
  handles its dependencies.
- A startup fault does not stop other modules.
- Add shared utilities when two or more modules need them.

Use `data-*` hooks to connect Webflow and code. Keep visual values in Webflow/CSS
and add focused tests for complex or high-risk behaviour.

See [startup and visibility](loader.md#readiness-and-visibility) for the
loader/bundle contract. Follow the selected module’s own setup and restart
instructions; a settled startup attempt does not prove success.
