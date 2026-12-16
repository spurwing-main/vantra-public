// Contact links: a link marked [data-contact-link] that shows an email address or a phone number takes its
// mailto: or tel: from the words it shows, so an editor changes the visible text once and the link follows.
// Any other text (LinkedIn, "Email us") keeps the link set in the Designer.
// On a computer (a mouse or trackpad), clicking an email link copies its address instead of opening the mail app
// (William's QA, 16 Dec: with no mail app set up, a mailto link does nothing; Tim: copy, not both): the link shows
// "Email copied" for two seconds ([data-copied], drawn in CSS) and a screen reader hears it. On a phone a tap opens
// the mail app as before.
import { setup } from "./setup.js";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE = /^\+?[\d\s().-]+$/;

export function contactHref(text) {
  const value = (text || "").replace(/\s+/g, " ").trim();
  if (EMAIL.test(value)) return `mailto:${value}`;
  if (!PHONE.test(value)) return null;
  // "+44 (0) 1423 802 178" dials +441423802178: the (0) is dropped after a country code.
  const dial = value.replace(/^(\+\d{1,3})\s*\(0\)/, "$1").replace(/[^\d+]/g, "").replace(/(?!^)\+/g, "");
  return dial.replace(/\D/g, "").length >= 7 ? `tel:${dial}` : null;
}

let status;
const announce = (text) => {
  if (!status) {
    status = document.createElement("span");
    status.setAttribute("role", "status");
    status.style.cssText = "position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap";
    document.body.append(status);
  }
  status.textContent = "";
  requestAnimationFrame(() => { status.textContent = text; });
};

export function initContactLinks(root = document) {
  for (const el of root.querySelectorAll("a[data-contact-link]")) {
    setup("contactLink", el, () => {
      const href = contactHref(el.textContent);
      if (href && el.getAttribute("href") !== href) el.setAttribute("href", href);
    });
  }
  for (const el of root.querySelectorAll('a[href^="mailto:"]')) {
    setup("copyEmail", el, ({ signal, keep }) => {
      let timer;
      el.addEventListener("click", (event) => {
        if (!matchMedia("(hover: hover) and (pointer: fine)").matches || !navigator.clipboard) return;
        event.preventDefault();
        const address = decodeURIComponent(el.getAttribute("href").slice(7).split("?")[0]);
        navigator.clipboard.writeText(address).then(() => {
          el.setAttribute("data-copied", "");
          announce(`${address} copied`);
          clearTimeout(timer);
          timer = setTimeout(() => el.removeAttribute("data-copied"), 2000);
        }, () => {});
      }, { signal });
      keep(() => {
        clearTimeout(timer);
        el.removeAttribute("data-copied");
      });
    });
  }
}
