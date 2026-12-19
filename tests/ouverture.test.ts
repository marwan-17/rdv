import { describe, expect, it } from "vitest";
import { etatOuverture, heureCourte, semaineDepuisLignes } from "@/lib/ouverture";
import { SEMAINE_TYPE, semaineDepuisGoogle, verifierSemaine } from "@/lib/metiers";

// 2027-01-12 est un mardi (heure d'hiver, UTC+1).
const a = (iso: string) => new Date(iso);

describe("ouverture", () => {
  it("formate les heures", () => {
    expect(heureCourte("09:00")).toBe("9:00");
    expect(heureCourte("14:30:00")).toBe("14:30");
  });
  it("ouvert pendant une plage", () => {
    expect(etatOuverture(SEMAINE_TYPE, a("2027-01-12T10:00:00+01:00"))).toEqual({ ouvert: true, texte: "jusqu'à 12:00" });
  });
  it("pause de midi", () => {
    expect(etatOuverture(SEMAINE_TYPE, a("2027-01-12T12:30:00+01:00"))).toEqual({ ouvert: false, texte: "rouvre à 14:00" });
  });
  it("avant l'ouverture", () => {
    expect(etatOuverture(SEMAINE_TYPE, a("2027-01-12T07:00:00+01:00"))).toEqual({ ouvert: false, texte: "ouvre à 9:00" });
  });
  it("le soir : demain", () => {
    expect(etatOuverture(SEMAINE_TYPE, a("2027-01-12T20:00:00+01:00"))).toEqual({ ouvert: false, texte: "ouvre demain à 9:00" });
  });
  it("samedi soir : mardi", () => {
    expect(etatOuverture(SEMAINE_TYPE, a("2027-01-16T19:00:00+01:00"))).toEqual({ ouvert: false, texte: "ouvre mardi à 9:00" });
  });
  it("semaine vide", () => {
    expect(etatOuverture([[], [], [], [], [], [], []]).ouvert).toBe(false);
  });
  it("lignes de la base → semaine triée", () => {
    const s = semaineDepuisLignes([{ weekday: 2, starts: "14:00:00", ends: "19:00:00" }, { weekday: 2, starts: "09:00:00", ends: "12:00:00" }]);
    expect(s[2]).toEqual([{ starts: "09:00", ends: "12:00" }, { starts: "14:00", ends: "19:00" }]);
  });
});

describe("horaires", () => {
  it("semaine type valide", () => expect(verifierSemaine(SEMAINE_TYPE)).toBeNull());
  it("refuse le chevauchement", () => {
    const s = SEMAINE_TYPE.map((j) => [...j]);
    s[2] = [{ starts: "09:00", ends: "13:00" }, { starts: "12:00", ends: "19:00" }];
    expect(verifierSemaine(s)).toMatch(/chevauchent/);
  });
  it("refuse une fin avant le début", () => {
    const s = SEMAINE_TYPE.map((j) => [...j]);
    s[3] = [{ starts: "12:00", ends: "09:00" }];
    expect(verifierSemaine(s)).toMatch(/après le début/);
  });
  it("refuse une semaine fermée", () => expect(verifierSemaine([[], [], [], [], [], [], []])).toMatch(/au moins un jour/));
  it("convertit les horaires Google", () => {
    const s = semaineDepuisGoogle([
      { open: { day: 2, hour: 9, minute: 0 }, close: { day: 2, hour: 12, minute: 0 } },
      { open: { day: 2, hour: 14, minute: 0 }, close: { day: 2, hour: 19, minute: 30 } },
      { open: { day: 5, hour: 18, minute: 0 }, close: { day: 6, hour: 2, minute: 0 } },
    ])!;
    expect(s[2]).toEqual([{ starts: "09:00", ends: "12:00" }, { starts: "14:00", ends: "19:30" }]);
    expect(s[5]).toEqual([{ starts: "18:00", ends: "23:59" }]);
    expect(s[1]).toEqual([]);
  });
});
