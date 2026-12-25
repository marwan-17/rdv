import { describe, expect, it } from "vitest";
import { addDays, fmtHour, fmtPrice, parisDay, parisTime, parisToDate, weekday } from "@/lib/time";

describe("heures de Paris <-> UTC", () => {
  it("hiver : UTC+1", () => {
    expect(parisToDate("2027-01-12", "09:00").toISOString()).toBe("2027-01-12T08:00:00.000Z");
  });
  it("été : UTC+2", () => {
    expect(parisToDate("2027-07-06", "09:00").toISOString()).toBe("2027-07-06T07:00:00.000Z");
  });

  // Nuit du 27 au 28 mars 2027 : à 2h il est 3h.
  it("passage à l'heure d'été : la veille, le matin même", () => {
    expect(parisToDate("2027-03-27", "09:00").toISOString()).toBe("2027-03-27T08:00:00.000Z");
    expect(parisToDate("2027-03-28", "09:00").toISOString()).toBe("2027-03-28T07:00:00.000Z");
  });
  it("passage à l'heure d'été : 2h30 n'existe pas, devient 3h30", () => {
    const d = parisToDate("2027-03-28", "02:30");
    expect(parisTime(d)).toBe("03:30");
    expect(parisDay(d)).toBe("2027-03-28");
  });
  it("passage à l'heure d'été : une journée de 9h à 19h dure 10 h", () => {
    const a = parisToDate("2027-03-28", "09:00").getTime();
    const b = parisToDate("2027-03-28", "19:00").getTime();
    expect((b - a) / 3600_000).toBe(10);
  });

  // Nuit du 30 au 31 octobre 2027 : à 3h il est 2h.
  it("passage à l'heure d'hiver", () => {
    expect(parisToDate("2027-10-30", "09:00").toISOString()).toBe("2027-10-30T07:00:00.000Z");
    expect(parisToDate("2027-10-31", "09:00").toISOString()).toBe("2027-10-31T08:00:00.000Z");
  });
  it("passage à l'heure d'hiver : 2h30 (en double) reste 2h30", () => {
    expect(parisTime(parisToDate("2027-10-31", "02:30"))).toBe("02:30");
  });
  it("aller-retour sur toutes les demi-heures d'une année", () => {
    for (let i = 0; i < 365; i++) {
      const day = addDays("2027-01-01", i);
      for (const t of ["00:00", "08:30", "12:00", "18:30", "23:30"]) {
        const d = parisToDate(day, t);
        expect(parisDay(d)).toBe(day);
        expect(parisTime(d)).toBe(t);
      }
    }
  });
});

describe("dates", () => {
  it("jours de la semaine (0 = dimanche)", () => {
    expect(weekday("2027-03-28")).toBe(0);
    expect(weekday("2027-01-12")).toBe(2);
  });
  it("ajout de jours en traversant le changement d'heure", () => {
    expect(addDays("2027-03-27", 1)).toBe("2027-03-28");
    expect(addDays("2027-10-30", 2)).toBe("2027-11-01");
  });
  it("formats", () => {
    expect(fmtHour("2027-01-12T08:00:00Z")).toBe("9h");
    expect(fmtHour("2027-01-12T08:30:00Z")).toBe("9h30");
    expect(fmtPrice(2000).replace(/\s/g, " ")).toBe("20 €");
    expect(fmtPrice(2250).replace(/\s/g, " ")).toBe("22,50 €");
  });
});
