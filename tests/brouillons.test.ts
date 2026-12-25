import { describe, expect, it } from "vitest";
import { exemples, salonDepuisBrouillon, type Brouillon } from "@/lib/brouillons";

const base: Brouillon = { code: "elegance-custom", nom: "Elegance Custom", metier: "barbier", ville: "Meaux", adresse: "32 avenue de l'Épinette", telephone: "", instagram: "elegancecustom", horaires: null, prestations: null };

describe("pages en brouillon", () => {
  it("n'invente aucun prix et annonce ce qui est un exemple", () => {
    expect(salonDepuisBrouillon(base).services.every((s) => s.price_cents === null)).toBe(true);
    expect(exemples(base)).toBe("Les prestations et les horaires sont des exemples.");
  });
  it("garde les vraies informations quand on les a", () => {
    const b = { ...base, horaires: [{ weekday: 1, starts: "10:00", ends: "19:30" }], prestations: [{ title: "Coupe", duration_min: 30, price_cents: 1500 }] };
    expect(salonDepuisBrouillon(b).hours).toEqual(b.horaires);
    expect(salonDepuisBrouillon(b).services[0].price_cents).toBe(1500);
    expect(exemples(b)).toBe("");
  });
});
