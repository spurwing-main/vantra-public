/* Reveals (Motion and Motion+ splitText, eased like the CSS --ease-out):
   - Headings: each line is a mask (heading-reveal_mask, clipped in CSS with room for descenders) and its
     words rise into it, 50ms apart; the hero heading after 0.2s, the others when 15% into the screen.
   - Hero: after the heading, the right-hand copy and buttons rise 16px and fade in, the avatars slide
     in from the left, 80ms apart, from 0.6s; the background photo or video settles from 1.06 to 1.
   - Scroll: labels, section intros, figures, client logos and the testimonial row fade in and rise
     24px when their top passes 88% of the screen, once, 80ms apart within a group.
   Durations come from the motion tokens. Content is hidden from first paint (heading-reveal CSS) only
   until its start is set (html.reveal-ready), and at most 3 seconds; reduced motion skips all of it. */
import { animate, inView, stagger as spread } from "motion";
import { splitText } from "motion-plus";

const HEAD = ".hero_heading, .title_text, [data-heading-reveal]";
const REVEAL = ".tagline, .section-heading .paragraph, .stat, .client-logo, .testimonials_track";
const EASE = [0.16, 1, 0.3, 1]; // expo.out, the CSS --ease-out
const EASE_EVEN = [0.5, 1, 0.89, 1]; // power2.out: the photo's long, even settle

function token(name) {
  const v = getComputedStyle(document.documentElement).getPropertyValue(name).trim();
  return v.endsWith("ms") ? parseFloat(v) / 1000 : parseFloat(v) || 0;
}

// Set a start state now (so nothing shows before it moves) and take it off when the move ends.
function from(elements, start, keyframes, options) {
  const list = [...elements];
  if (!list.length) return;
  for (const el of list) Object.assign(el.style, start);
  animate(list, keyframes, options).then(() => {
    for (const el of list) for (const key of Object.keys(start)) el.style[key] = "";
  });
}

export function initReveal(root = document) {
  const html = document.documentElement;
  const done = () => html.classList.add("reveal-ready");
  if (html.hasAttribute("data-reveal-init")) return;
  html.setAttribute("data-reveal-init", "");
  if (!matchMedia("(prefers-reduced-motion: no-preference)").matches) return done();

  const reveal = token("--motion-reveal");
  const stagger = token("--motion-stagger");
  const intro = token("--motion-intro");
  const cfg = (window.headingReveal ||= { duration: 1, stagger: 0.05, delay: 0.2, margin: "0px 0px -15% 0px" });

  for (const h of root.querySelectorAll(HEAD)) {
    if (h.matches('[data-heading-reveal="off"]') || h.hasAttribute("data-heading-split")) continue;
    h.setAttribute("data-heading-split", "");
    const hero = h.matches(".hero_heading");
    let played = false;
    let go = hero;
    let words = [];
    const rise = () => {
      played = true;
      return animate(words, { transform: ["translateY(130%)", "translateY(0%)"] }, {
        duration: cfg.duration,
        ease: EASE,
        delay: spread(cfg.stagger, { startDelay: hero ? cfg.delay : 0 }),
      });
    };
    // Splits again when the width changes or a font loads; a heading that has risen stays up.
    splitText(h, (result) => {
      words = result.words;
      if (played) return;
      for (const word of words) word.style.transform = "translateY(130%)";
      if (go) return rise();
    }, { wordClass: "heading-reveal_word", lineClass: "heading-reveal_line heading-reveal_mask" });
    if (!hero) {
      const stop = inView(h, () => {
        stop();
        go = true;
        if (!played) rise();
      }, { margin: cfg.margin });
    }
  }

  const hero = root.querySelector(".hero");
  if (hero) {
    const late = { duration: reveal, ease: EASE, delay: spread(stagger, { startDelay: 0.6 }) };
    from(hero.querySelectorAll(".hero_intro, .hero_statement, .hero_buttons, .hero_people-text"),
      { opacity: "0", transform: "translateY(16px)" }, { opacity: [0, 1], transform: ["translateY(16px)", "translateY(0px)"] }, late);
    from(hero.querySelectorAll(".hero_avatar"),
      { opacity: "0", transform: "translateX(-12px)" }, { opacity: [0, 1], transform: ["translateX(-12px)", "translateX(0px)"] }, late);
    from(hero.querySelectorAll(".hero_image, .hero_video"),
      { transform: "scale(1.06)" }, { transform: ["scale(1.06)", "scale(1)"] }, { duration: intro, ease: EASE_EVEN });
  }

  // Items entering together (one frame) rise as one group, 80ms apart.
  const items = [...root.querySelectorAll(REVEAL)].filter((el) => !el.closest('.hero, .w-condition-invisible, [data-reveal="off"]'));
  let batch = [];
  const flush = () => {
    const group = batch;
    batch = [];
    animate(group, { opacity: [0, 1], transform: ["translateY(24px)", "translateY(0px)"] }, { duration: reveal, ease: EASE, delay: spread(stagger) })
      .then(() => group.forEach((el) => { el.style.opacity = ""; el.style.transform = ""; }));
  };
  for (const el of items) {
    el.style.opacity = "0";
    el.style.transform = "translateY(24px)";
    const stop = inView(el, () => {
      stop();
      if (!batch.length) requestAnimationFrame(flush);
      batch.push(el);
    }, { margin: "0px 0px -12% 0px", amount: 0 });
  }
  done();
}
