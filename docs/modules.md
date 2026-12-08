# Site modules

Keep one independent behaviour per file. Export its start function:

```js
// src/modules/example.js
export function initExample(root = document) {
  for (const element of root.querySelectorAll("[data-example]")) {
    // Add the module action here.
  }
}
```

Add it to the modules array in `src/modules/index.js`. A module that only some
pages need loads on demand, when its hook is on the page:
`{ name: "example", init: lazy("[data-example]", async () => (await import("./example.js")).initExample) }`.
Shared motion tokens, eases and helpers are in `src/modules/motion.js`.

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
