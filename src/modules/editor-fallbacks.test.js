import { beforeEach, describe, expect, it } from "vitest";
import { initTeamLabels } from "./team-labels.js";
import { modules } from "./index.js";

beforeEach(() => {
  document.head.innerHTML = "";
  document.body.innerHTML = "";
});

describe("FAQ markup", () => {
  it("is not a script module: Microdata lives in the Webflow HTML", () => {
    expect(modules.map((m) => m.name)).not.toContain("faqSchema");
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
