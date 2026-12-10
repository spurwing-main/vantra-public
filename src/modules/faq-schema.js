/* FAQ search markup: the FAQs section's question list carries FAQPage Microdata.
   - Its id is built here from the page's own address (the canonical link, else this URL) plus #faq, so a
     duplicated page can never keep another page's id. A second FAQ list on one page gets #faq-2, and so on.
   - The section's "Search markup" switch writes data-faq-schema on the list. Off ("false") removes the
     FAQPage and Question/Answer markup from that list, so only pages meant to carry it do. A list without the
     attribute keeps its markup, as before the switch existed.
   Hook: the FAQPage list, [itemtype$="/FAQPage"]. */
import { setup } from "./setup.js";

export const FAQ_LISTS = '[itemtype$="/FAQPage"]';
const MARKUP = ["itemscope", "itemtype", "itemprop", "itemid"];

// The page's address without query or hash: the canonical link when there is one, else this URL.
export function pageAddress(doc = document) {
  const canonical = doc.querySelector('link[rel="canonical"][href]')?.href;
  const url = new URL(canonical || doc.location.href);
  return `${url.origin}${url.pathname}`;
}

const isOff = (list) => (list.getAttribute("data-faq-schema") || "").trim().toLowerCase() === "false";

export function initFaqSchema(root = document) {
  const doc = root.ownerDocument || root;
  const address = pageAddress(doc);
  for (const list of root.querySelectorAll(FAQ_LISTS)) {
    setup("faqSchema", list, () => {
      if (isOff(list)) {
        for (const el of [list, ...list.querySelectorAll("[itemscope], [itemprop], [itemtype]")]) {
          for (const name of MARKUP) el.removeAttribute(name);
        }
        return;
      }
      // Number the lists still marked up, in page order, so each id on the page is unique.
      const n = [...doc.querySelectorAll(FAQ_LISTS)].filter((el) => !isOff(el)).indexOf(list) + 1;
      list.setAttribute("itemid", `${address}#faq${n > 1 ? `-${n}` : ""}`);
    });
  }
}
