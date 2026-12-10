import { beforeEach, describe, expect, it } from "vitest";
import { initFaqSchema, pageAddress } from "./faq-schema.js";
import { initTeamLabels } from "./team-labels.js";
import { modules } from "./index.js";

const faqList = (attrs = "") => `<div itemscope="itemscope" itemtype="https://schema.org/FAQPage" ${attrs} data-accordion="component">
  <div itemscope itemprop="mainEntity" itemtype="https://schema.org/Question"><h3><button><span itemprop="name">Q</span></button></h3>
  <div itemscope itemprop="acceptedAnswer" itemtype="https://schema.org/Answer"><div itemprop="text"><p>A</p></div></div></div></div>`;

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("FAQ search markup", () => {
  it("builds the id from this page's address, not a typed value", () => {
    document.body.innerHTML = faqList('itemid="https://vantrapartners.com/sectors/consumer#faq"');
    initFaqSchema();
    expect(document.querySelector("[itemtype$='/FAQPage']").getAttribute("itemid")).toBe("https://example.webflow.io/#faq");
  });

  it("prefers the canonical link and drops its query and hash", () => {
    document.head.innerHTML = '<link rel="canonical" href="https://vantrapartners.com/about?x=1#top">';
    expect(pageAddress()).toBe("https://vantrapartners.com/about");
    document.body.innerHTML = faqList('data-faq-schema="true"');
    initFaqSchema();
    expect(document.querySelector("[itemtype$='/FAQPage']").getAttribute("itemid")).toBe("https://vantrapartners.com/about#faq");
  });

  it("gives a second list on one page its own id", () => {
    document.body.innerHTML = faqList() + faqList('data-faq-schema="false"') + faqList();
    initFaqSchema();
    const ids = [...document.querySelectorAll("[itemid]")].map((el) => el.getAttribute("itemid"));
    expect(ids).toEqual(["https://example.webflow.io/#faq", "https://example.webflow.io/#faq-2"]);
  });

  it("removes all FAQ markup where the switch is off, and keeps the content", () => {
    document.body.innerHTML = faqList('data-faq-schema="False" itemid="x"');
    initFaqSchema();
    expect(document.querySelector("[itemscope], [itemprop], [itemtype], [itemid]")).toBeNull();
    expect(document.querySelector("button").textContent).toBe("Q");
    expect(document.querySelector("[data-accordion]")).not.toBeNull();
  });

  it("runs once per list and is in the module list", () => {
    document.body.innerHTML = faqList();
    initFaqSchema();
    document.querySelector("[itemid]").setAttribute("itemid", "kept");
    initFaqSchema();
    expect(document.querySelector("[itemid]").getAttribute("itemid")).toBe("kept");
    expect(modules.map((m) => m.name)).toContain("faqSchema");
  });
});

describe("Team card labels", () => {
  const card = (name, contact, linkedin) => `<div class="team-card"><div class="team-card_media"><div class="team-card_links">
    <a class="team-card_email-link" href="/contact"${contact === undefined ? "" : ` aria-label="${contact}"`}></a>
    <a class="team-card_linkedin-link" href="#"${linkedin === undefined ? "" : ` aria-label="${linkedin}"`}></a></div></div>
    <div class="title"><h3 class="title_text">${name}</h3></div><p class="team-card_role">Role</p></div>`;
  const labels = () => [...document.querySelectorAll(".team-card a")].map((a) => a.getAttribute("aria-label"));

  it("fills default or empty labels from the name", () => {
    document.body.innerHTML = card("Ben  Hornsey", "Contact Vantra", "Vantra Partners on LinkedIn") + card("Ann Lee", "", undefined);
    initTeamLabels();
    expect(labels()).toEqual(["Contact Vantra about Ben Hornsey", "Ben Hornsey on LinkedIn", "Contact Vantra about Ann Lee", "Ann Lee on LinkedIn"]);
  });

  it("keeps labels an editor typed", () => {
    document.body.innerHTML = card("Ben Hornsey", "Email Ben", "Ben's profile");
    initTeamLabels();
    expect(labels()).toEqual(["Email Ben", "Ben's profile"]);
  });

  it("leaves a sample card alone and is in the module list", () => {
    document.body.innerHTML = card("Set name", "Contact Vantra", "Vantra Partners on LinkedIn");
    initTeamLabels();
    expect(labels()).toEqual(["Contact Vantra", "Vantra Partners on LinkedIn"]);
    expect(modules.map((m) => m.name)).toContain("teamLabels");
  });
});
