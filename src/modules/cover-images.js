/* Cover images: a photo that fills a box taller than its own shape (object-fit: cover) is drawn wider than the box,
   but Webflow's sizes says the box width, so a narrow low-density screen picks a source far too small and the
   dithered hero and Global reach field blur. This sets sizes to the width the image is drawn at.
   Hooks: [data-cover-image] on any such image, and [data-field-image]: the Global reach field and the Hero media
   image (Home hero and Page hero). */
import { setup } from "./setup.js";

export const COVER_IMAGES = "img[data-cover-image], img[data-field-image]";

export function initCoverImages(root = document) {
  for (const img of root.querySelectorAll(COVER_IMAGES)) {
    if (!img.srcset) continue;
    setup("coverImage", img, ({ signal, keep }) => {
      /* The shape is read once: the browser scales naturalWidth and naturalHeight to the current sizes and rounds
         them, so re-reading it after each change can move the result by a pixel and sizes never settles. */
      let ratio = 0;
      const fit = () => {
        const box = img.getBoundingClientRect();
        if (!ratio && img.naturalHeight) ratio = img.naturalWidth / img.naturalHeight;
        if (!box.width || !ratio) return;
        const drawn = `${Math.ceil(Math.max(box.width, box.height * ratio))}px`;
        if (img.sizes !== drawn) img.sizes = drawn;
      };
      if (img.complete) fit();
      img.addEventListener("load", fit, { signal });
      keep(new ResizeObserver(fit)).observe(img);
    });
  }
}
