/* Hero video: muted and looping (Webflow drops those two attributes), so it may autoplay inline;
   reduced motion stops it so it neither plays nor downloads. */
import { setup } from "./setup.js";

export function initHeroVideo(root = document) {
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  for (const v of root.querySelectorAll('[data-hero-video][src]:not([src=""])')) {
    setup("heroVideo", v, () => {
      v.setAttribute("data-hero-video-ready", "");
      v.muted = true;
      v.loop = true;
      if (still) {
        v.autoplay = false;
        v.pause();
        v.removeAttribute("src");
        v.load();
      } else v.play()?.catch(() => {});
    });
  }
}
