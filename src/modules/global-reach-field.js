/* Global reach field ([data-field] section, [data-field-cell], [data-field-image]): near the viewport,
   read the drawn marks once into a mask; a mouse over the band brings up a gold layer through that mask
   in a soft circle that trails the pointer. The frame loop runs only while the circle is catching up, so
   a still pointer or a band off screen costs nothing. Only with a fine pointer and no reduced motion. */
const OK = "(prefers-reduced-motion: no-preference) and (hover: hover) and (pointer: fine)";

export function initGlobalReachField(root = document) {
  const ok = matchMedia(OK);
  for (const section of root.querySelectorAll("[data-field]:not([data-field-ready])")) {
    const cell = section.querySelector("[data-field-cell]");
    const img = cell?.querySelector("[data-field-image]");
    if (!img || !ok.matches) continue;
    section.setAttribute("data-field-ready", "");
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      (window.requestIdleCallback || setTimeout)(() => build(section, cell, img, ok));
    }, { rootMargin: "50% 0px" });
    observer.observe(section);
  }
}

async function build(section, cell, img, ok) {
  const source = new Image();
  source.crossOrigin = "anonymous";
  source.src = img.currentSrc || img.src;
  try {
    await source.decode();
  } catch {
    return;
  }
  const { naturalWidth: w, naturalHeight: h } = source;
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(source, 0, 0);
  const data = context.getImageData(0, 0, w, h);
  const p = data.data;
  // Navy reads about 24 red, a mark about 160: the red channel's rise above navy is how much mark a pixel holds.
  for (let i = 0; i < p.length; i += 4) {
    const alpha = (p[i] - 50) * 2.6;
    p[i] = p[i + 1] = p[i + 2] = 255;
    p[i + 3] = Math.max(0, Math.min(255, alpha));
  }
  context.putImageData(data, 0, 0);
  canvas.toBlob((blob) => {
    if (blob) wire(section, cell, URL.createObjectURL(blob), ok);
  });
}

function wire(section, cell, url, ok) {
  const glow = document.createElement("div");
  glow.className = "global-reach_glow";
  glow.setAttribute("aria-hidden", "true");
  glow.style.setProperty("--field-mask", `url("${url}")`);
  cell.append(glow);

  let x = 0;
  let y = 0;
  let tx = 0;
  let ty = 0;
  let raf = 0;
  let last = 0;
  let lag = 0.12;
  const aim = (event) => {
    const r = cell.getBoundingClientRect();
    tx = event.clientX - r.left;
    ty = event.clientY - r.top;
  };
  const paint = () => {
    glow.style.setProperty("--gx", `${x.toFixed(1)}px`);
    glow.style.setProperty("--gy", `${y.toFixed(1)}px`);
  };
  // Ease toward the pointer at the same pace whatever the frame rate.
  const step = (time) => {
    const k = 1 - Math.pow(1 - lag, Math.min(time - last, 64) / 16.67);
    last = time;
    x += (tx - x) * k;
    y += (ty - y) * k;
    paint();
    raf = Math.abs(tx - x) + Math.abs(ty - y) > 0.4 ? requestAnimationFrame(step) : 0;
  };

  section.addEventListener("pointerenter", (event) => {
    if (event.pointerType !== "mouse" || !ok.matches) return;
    lag = parseFloat(getComputedStyle(section).getPropertyValue("--field-lag")) || 0.12;
    aim(event);
    x = tx;
    y = ty;
    paint();
    glow.setAttribute("data-on", "");
  });
  section.addEventListener("pointermove", (event) => {
    if (event.pointerType !== "mouse" || !ok.matches) return;
    aim(event);
    glow.setAttribute("data-on", "");
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(step);
    }
  });
  section.addEventListener("pointerleave", () => glow.removeAttribute("data-on"));
  section._fieldLoop = () => raf;
}
