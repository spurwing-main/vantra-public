// Contact links: a link marked [data-contact-link] that shows an email address or a phone number takes its
// mailto: or tel: from the words it shows, so an editor changes the visible text once and the link follows.
// Any other text (LinkedIn, "Email us") keeps the link set in the Designer.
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

export function initContactLinks(root = document) {
  for (const el of root.querySelectorAll("a[data-contact-link]")) {
    setup("contactLink", el, () => {
      const href = contactHref(el.textContent);
      if (href && el.getAttribute("href") !== href) el.setAttribute("href", href);
    });
  }
}
