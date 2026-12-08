/* One way to start a part of the page: setup("name", el, ({ signal, keep }) => { … }).
   A second call for the same name and element does nothing, so a part is never bound twice.
   Listeners take { signal }; keep(x) releases anything else when the part stops: a function is called,
   an observer is disconnected, a Motion animation is stopped. release(el, name) stops a part;
   if its start throws, whatever it had bound is released before the error goes on. */
const parts = new WeakMap();

const free = (item) => {
  if (typeof item === "function") item();
  else if (item?.disconnect) item.disconnect();
  else if (item?.stop) item.stop();
  else if (item?.cancel) item.cancel();
};

export function setup(name, el, start) {
  let named = parts.get(el);
  if (!named) parts.set(el, (named = new Map()));
  if (named.has(name)) return;
  const controller = new AbortController();
  const { signal } = controller;
  named.set(name, controller);
  const held = [];
  signal.addEventListener("abort", () => {
    named.delete(name);
    for (const item of held.splice(0)) free(item);
  }, { once: true });
  const keep = (item) => {
    if (signal.aborted) free(item);
    else held.push(item);
    return item;
  };
  const fail = (error) => {
    controller.abort();
    throw error;
  };
  try {
    const result = start({ signal, keep });
    return result?.then ? result.catch(fail) : result;
  } catch (error) {
    fail(error);
  }
}

// Stop one part (or every part) started on el.
export function release(el, name) {
  const named = parts.get(el);
  if (!named) return;
  for (const [key, controller] of [...named]) if (!name || key === name) controller.abort();
}
