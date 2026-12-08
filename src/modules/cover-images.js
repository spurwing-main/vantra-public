/* Cover images: a photo that fills a box taller than its own shape (object-fit: cover) is drawn wider than the box,
   but Webflow's sizes says the box width, so a narrow low-density screen picks a source far too small and the
   dithered hero and Global reach field blur. This sets sizes to the width the image is drawn at.
   Hooks: [data-cover-image] on any such image, the Global reach [data-field-image], and the Hero's own image
   (the img directly inside the [data-wf--hero--variant] section). */
import { setup } from "./setup.js";

export const COVER_IMAGES = "img[data-cover-image], img[data-field-image], [data-wf--hero--variant] > img";

export function initCoverImages(root = document) {
  for (const img of root.querySelectorAll(COVER_IMAGES)) {
    if (!img.srcset) continue;
    setup("coverImage", img, ({ signal, keep }) => {
      const fit = () => {
        const box = img.getBoundingClientRect();
        const ratio = img.naturalWidth / img.naturalHeight;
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
