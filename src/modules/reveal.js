/* Reveals (GSAP with ScrollTrigger and SplitText, eased expo.out like the CSS --ease-out):
   - Headings: each line is a mask and its words rise into it.
   - Hero: after the heading, the right-hand copy and buttons rise 16px and fade in, the avatars slide
     in from the left, 80ms apart, from 0.6s; the background photo or video settles from 1.06 to 1.
   - Scroll: labels, section intros, figures, client logos and the testimonial row fade in and rise
     24px when their top passes 88% of the screen, once, 80ms apart within a group.
   Durations come from the motion tokens. Content is hidden from first paint (heading-reveal CSS) only
   until its start is set (html.reveal-ready), and at most 3 seconds; reduced motion skips all of it. */
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { SplitText } from "gsap/SplitText";

const HEAD = ".hero_heading, .title_text, [data-heading-reveal]";
const REVEAL = ".tagline, .section-heading .paragraph, .stat, .client-logo, .testimonials_track";

function token(name) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v.endsWith("ms") ? parseFloat(v) / 1000 : parseFloat(v) || 0;
}

export function initReveal(root = document) {
  const html = document.documentElement;
  const done = () => html.classList.add("reveal-ready");
  if (html.hasAttribute("data-reveal-init")) return;
  html.setAttribute("data-reveal-init", "");
  if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return done();

  gsap.registerPlugin(ScrollTrigger, SplitText);
  const reveal = token("--motion-reveal");
  const stagger = token("--motion-stagger");
  const intro = token("--motion-intro");
  const cfg = (window.headingReveal ||= { duration: 1, stagger: 0.05, ease: "expo.out", start: "top 85%", heroDelay: 0.2 });

  for (const h of root.querySelectorAll(HEAD)) {
    if (h.matches('[data-heading-reveal="off"]') || h.hasAttribute("data-heading-split")) continue;
    const hero = h.matches(".hero_heading");
    SplitText.create(h, {
      type: "lines,words",
      mask: "lines",
      autoSplit: true,
      linesClass: "heading-reveal_line",
      wordsClass: "heading-reveal_word",
      onSplit(self) {
        h.setAttribute("data-heading-split", "");
        self.masks.forEach((m) => m.classList.add("heading-reveal_mask"));
        return gsap.from(self.words, {
          yPercent: 130,
          duration: cfg.duration,
          ease: cfg.ease,
          stagger: cfg.stagger,
          delay: hero ? cfg.heroDelay : 0,
          force3D: false,
          scrollTrigger: hero ? null : { trigger: h, start: cfg.start, once: true },
        });
      },
    });
  }

  const hero = root.querySelector(".hero");
  if (hero) {
    const copy = hero.querySelectorAll(".hero_intro, .hero_statement, .hero_buttons, .hero_people-text");
    gsap.from(copy, { y: 16, autoAlpha: 0, duration: reveal, ease: "expo.out", stagger, delay: 0.6, clearProps: "transform,opacity,visibility" });
    gsap.from(hero.querySelectorAll(".hero_avatar"), { x: -12, autoAlpha: 0, duration: reveal, ease: "expo.out", stagger, delay: 0.6, clearProps: "transform,opacity,visibility" });
    // The photo's settle is long and even (power2), or expo would finish it in the first 300ms.
    gsap.from(hero.querySelectorAll(".hero_image, .hero_video"), { scale: 1.06, duration: intro, ease: "power2.out", clearProps: "transform" });
  }

  const items = [...root.querySelectorAll(REVEAL)].filter((el) => !el.closest('.hero, .w-condition-invisible, [data-reveal="off"]'));
  gsap.set(items, { opacity: 0, y: 24 });
  ScrollTrigger.batch(items, {
    start: "top 88%",
    once: true,
    onEnter: (batch) => gsap.to(batch, { opacity: 1, y: 0, duration: reveal, ease: "expo.out", stagger, clearProps: "transform,opacity" }),
  });
  done();
}
