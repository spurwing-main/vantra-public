/* Team card: the envelope and LinkedIn icons need a spoken name per person ("Contact Vantra about Ben
   Hornsey", "Ben Hornsey on LinkedIn"). Webflow cannot join the Name field into a label, so editors had to
   type both labels on every card. This fills a label from the card's name when the label is still empty or
   at its default; a label the editor typed is kept. Without the script the default label stays.
   Hooks: .team-card, its .title_text name, .team-card_email-link and .team-card_linkedin-link. */
import { setup } from "./setup.js";

export const TEAM_CARDS = ".team-card";
// The Team card's default labels and its sample name; a label still at one of these is filled from the name.
export const DEFAULT_CONTACT_LABELS = ["", "contact vantra"];
export const DEFAULT_LINKEDIN_LABELS = ["", "vantra partners on linkedin"];
const SAMPLE_NAMES = ["", "set name"];

const unset = (el, defaults) => defaults.includes((el.getAttribute("aria-label") || "").trim().toLowerCase());

export function initTeamLabels(root = document) {
  for (const card of root.querySelectorAll(TEAM_CARDS)) {
    setup("teamLabels", card, () => {
      const name = (card.querySelector(".title_text")?.textContent || "").replace(/\s+/g, " ").trim();
      if (SAMPLE_NAMES.includes(name.toLowerCase())) return;
      const contact = card.querySelector(".team-card_email-link");
      if (contact && unset(contact, DEFAULT_CONTACT_LABELS)) contact.setAttribute("aria-label", `Contact Vantra about ${name}`);
      const linkedin = card.querySelector(".team-card_linkedin-link");
      if (linkedin && unset(linkedin, DEFAULT_LINKEDIN_LABELS)) linkedin.setAttribute("aria-label", `${name} on LinkedIn`);
    });
  }
}
