import { describe, expect, it } from "vitest";
import { COMPARAISONS, METIERS_SITE, PAGES, SITE, VILLES } from "@/lib/site/contenu";
import { cheminsAEnvoyer, urlsAEnvoyer } from "@/lib/site/indexnow";

/** Pages déjà connues de Bing (envoyées à la main le 23/12/2026). Ne rien y ajouter : une nouvelle page prend un enLigneLe. */
const DEJA_ENVOYEES = [
  "/", "/tarifs", "/a-propos", "/contact", "/comparer", "/alternative-planity", "/alternative-booksy", "/alternative-treatwell", "/alternative-fresha",
  "/comparatif/logiciels-reservation-barbier", "/migrer-depuis-kiute-wavy", "/barbier", "/coiffeur", "/institut-de-beaute", "/sante-bien-etre", "/coach-sportif",
  "/villes", "/blog", "/mentions-legales", "/cgv", "/confidentialite", "/plan-du-site",
  ...["paris", "marseille", "lyon", "toulouse", "nice", "nantes", "montpellier", "strasbourg", "bordeaux", "lille", "rennes", "toulon", "reims", "saint-etienne", "le-havre"].map((v) => `/logiciel-rendez-vous/${v}`),
];

describe("envoi quotidien à IndexNow", () => {
  it("toute nouvelle page fixe a une date de mise en ligne valide", () => {
    expect(PAGES.length).toBeGreaterThan(COMPARAISONS.length + METIERS_SITE.length + VILLES.length);
    const oubliees = PAGES.filter((p) => !DEJA_ENVOYEES.includes(p.chemin) && !/^\d{4}-\d{2}-\d{2}$/.test(p.enLigneLe ?? "")).map((p) => p.chemin);
    expect(oubliees, "ajouter enLigneLe à ces pages dans lib/site/contenu.ts").toEqual([]);
  });

  it("envoie les pages et articles récents, pas les anciens ni les futurs", () => {
    const chemins = cheminsAEnvoyer(new Date("2026-12-25T06:00:30Z"));
    expect(chemins).toEqual(expect.arrayContaining(["/blog/prix-booksy", "/blog/planity-avis", "/barbier/rendez-vous-en-dm", "/institut-de-beaute/prothesiste-ongulaire"]));
    for (const c of ["/blog/rappel-rendez-vous-sms-ou-email", "/blog/planity-ou-booksy", "/tarifs"]) expect(chemins).not.toContain(c);
    expect(cheminsAEnvoyer(new Date("2026-12-27T06:00:30Z"))).not.toContain("/barbier/rendez-vous-en-dm");
  });

  it("envoie tout le site sur demande, sans article futur ni doublon", () => {
    const urls = urlsAEnvoyer(cheminsAEnvoyer(new Date("2026-12-24T12:00:00Z"), true));
    expect(urls).toContain(`${SITE}/tarifs`);
    expect(urls).not.toContain(`${SITE}/blog/prix-booksy`);
    expect(new Set(urls).size).toBe(urls.length);
  });
});
