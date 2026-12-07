// Video: each [data-video] block becomes a Plyr player when someone presses its play button.
// Without this script, or if Plyr fails to load, the poster and "Watch the video" link stay.
// Plyr loads only on pages with a video, when one comes near the screen or is played.
export function initVideo(root = document) {
const blocks = root.querySelectorAll("[data-video]:not([data-video-ready])");

if (blocks.length) {
  const PLYR = "https://cdnjs.cloudflare.com/ajax/libs/plyr/3.7.8/";
  let loading;

  // Load Plyr's script and styles once.
  const loadPlyr = () =>
    (loading ??= new Promise((resolve, reject) => {
      const css = document.createElement("link");
      css.rel = "stylesheet";
      css.href = PLYR + "plyr.css";
      document.head.append(css);
      const js = document.createElement("script");
      js.src = PLYR + "plyr.min.js";
      js.onload = () => resolve(window.Plyr);
      js.onerror = reject;
      document.head.append(js);
    }));

  // YouTube (youtu.be, watch, embed, shorts) or Vimeo (numeric id); anything else is a file.
  const provider = (src) => {
    let url;
    try {
      url = new URL(src, location.href);
    } catch {
      return null;
    }
    const host = url.hostname.replace(/^(www|m)\./, "");
    const path = url.pathname.split("/").filter(Boolean);
    if (host === "youtu.be") return { name: "youtube", id: path[0] };
    if (host === "youtube.com" || host === "youtube-nocookie.com") {
      const id = ["embed", "shorts"].includes(path[0]) ? path[1] : url.searchParams.get("v");
      return id ? { name: "youtube", id } : null;
    }
    if (host === "vimeo.com" || host === "player.vimeo.com") {
      const id = path.find((part) => /^\d+$/.test(part));
      return id ? { name: "vimeo", id } : null;
    }
    return null;
  };

  const start = async (block) => {
    const poster = block.querySelector("[data-video-poster]");
    const link = block.querySelector("[data-video-link]");
    const play = block.querySelector("[data-video-play]");
    let el;
    try {
      const Plyr = await loadPlyr();
      const found = provider(block.dataset.videoSrc);
      if (found) {
        el = document.createElement("div");
        el.dataset.plyrProvider = found.name;
        el.dataset.plyrEmbedId = found.id;
      } else {
        el = document.createElement("video");
        el.playsInline = true;
        el.controls = true;
        el.preload = "none";
        const image = poster && (poster.currentSrc || poster.src);
        if (image) el.poster = image;
        const source = document.createElement("source");
        source.src = block.dataset.videoSrc;
        el.append(source);
      }
      block.append(el);
      const player = new Plyr(el, {
        title: block.dataset.videoTitle || "Video",
        // The block's own ratio (its Variant), so the player takes the poster's box.
        ratio: getComputedStyle(block).aspectRatio.replace(" / ", ":"),
        iconUrl: PLYR + "plyr.svg", // icons from the same pinned copy, not cdn.plyr.io
        youtube: { noCookie: true, rel: 0 },
        vimeo: { dnt: true },
      });
      for (const part of [poster, link, play]) if (part) part.style.display = "none";
      // Starts because the visitor pressed play; nothing plays on its own.
      player.once("ready", () => player.play());
    } catch (error) {
      // Put the link back so the video can still be watched.
      el?.remove();
      block.removeAttribute("data-video-ready");
      if (link) link.style.removeProperty("display");
      console.warn("Video player did not load", error);
    }
  };

  // Fetch Plyr early once any video is within 200px of the screen.
  const nearby = new IntersectionObserver(
    (entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        nearby.disconnect();
        loadPlyr().catch(() => {});
      }
    },
    { rootMargin: "200px" },
  );

  // Swap the link for the play button, named after the video for screen readers.
  for (const block of blocks) {
    const play = block.querySelector("[data-video-play]");
    const link = block.querySelector("[data-video-link]");
    if (!block.dataset.videoSrc || !play) continue;
    play.setAttribute("aria-label", `Play video: ${block.dataset.videoTitle || "Video"}`);
    play.addEventListener("click", () => start(block), { once: true });
    block.setAttribute("data-video-ready", "");
    if (link) link.style.display = "none";
    nearby.observe(block);
  }
}

// Background video: each [data-video-background] block plays its file muted and on a
// loop, as decoration behind the content. It plays only while on screen and never with
// reduced motion, when the poster stays. Without this script the poster stays.
const backgrounds = [...root.querySelectorAll("[data-video-background]:not([data-video-background-ready])")].filter(
  (block) => block.dataset.videoBackgroundSrc,
);
for (const block of backgrounds) block.setAttribute("data-video-background-ready", "");

if (backgrounds.length) {
  const reduced = matchMedia("(prefers-reduced-motion: reduce)");
  const videos = new Map();
  const visible = new Set();

  const sync = (video) => {
    if (visible.has(video) && !reduced.matches) {
      // A browser that refuses autoplay leaves the poster showing.
      video.play().catch(() => {});
    } else {
      video.pause();
    }
  };

  const seen = new IntersectionObserver((entries) => {
    for (const { target, isIntersecting } of entries) {
      const video = videos.get(target);
      if (isIntersecting) visible.add(video);
      else visible.delete(video);
      sync(video);
    }
  });

  for (const block of backgrounds) {
    const poster = block.querySelector("[data-video-poster]");
    const video = document.createElement("video");
    video.defaultMuted = true; // the muted attribute
    video.muted = true;
    video.loop = true;
    video.playsInline = true;
    video.preload = "none";
    video.setAttribute("aria-hidden", "true");
    const image = poster && (poster.currentSrc || poster.src);
    if (image) video.poster = image;
    video.src = block.dataset.videoBackgroundSrc;
    block.append(video);
    videos.set(block, video);
    seen.observe(block);
  }

  reduced.addEventListener("change", () => videos.forEach(sync));
}
}
