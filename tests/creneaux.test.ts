import { describe, expect, it } from "vitest";
import { grouperCreneaux, etiquetteJour, jourCourt, moisAnnee, quandRelatif, heureAffichee } from "@/lib/creneaux";

describe("créneaux", () => {
  it("regroupe par jour de Paris et fusionne les membres", () => {
    const g = grouperCreneaux([
      { starts_at: "2027-01-12T08:00:00Z", member_id: "a" },
      { starts_at: "2027-01-12T08:00:00Z", member_id: "b" },
      { starts_at: "2027-01-12T22:30:00Z", member_id: "a" }, // 23:30 à Paris, encore le 12
      { starts_at: "2027-01-12T23:15:00Z", member_id: "a" }, // 00:15 le 13 à Paris
      { starts_at: "2027-01-12T07:45:00Z", member_id: "b" },
    ]);
    expect(g.map((j) => j.jour)).toEqual(["2027-01-12", "2027-01-13"]);
    expect(g[0].horaires.map((h) => h.heure)).toEqual(["08:45", "09:00", "23:30"]);
    expect(g[0].horaires[1].membres).toEqual(["a", "b"]);
  });
  it("heure d'été", () => {
    expect(grouperCreneaux([{ starts_at: "2027-06-15T07:40:00Z", member_id: "a" }])[0].horaires[0].heure).toBe("09:40");
  });
  it("libellés", () => {
    expect(etiquetteJour("2026-12-15")).toEqual({ court: "mar.", numero: "15" });
    expect(jourCourt("2026-12-16")).toBe("Mer. 16 déc.");
    expect(moisAnnee("2026-12-16")).toBe("Décembre 2026");
    expect(quandRelatif("2026-12-16", "2026-12-16")).toBe("aujourd'hui");
    expect(quandRelatif("2026-12-17", "2026-12-16")).toBe("demain");
    expect(quandRelatif("2026-12-18", "2026-12-16")).toBe("vendredi 18 décembre");
    expect(heureAffichee("09:40")).toBe("9:40");
  });
});
