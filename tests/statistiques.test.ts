import { describe, expect, it } from "vitest";
import { lignes } from "@/lib/statistiques";

describe("lignes (Vercel Web Analytics)", () => {
  it("lit pages vues et visiteurs par dimension", () => {
    expect(lignes([{ requestPath: "/", visitors: 3, pageviews: 5 }], "requestPath")).toEqual([{ cle: "/", visiteurs: 3, vues: 5 }]);
  });
  it("source vide = accès direct, données absentes = liste vide", () => {
    expect(lignes([{ referrerHostname: "", visitors: 1, pageviews: 1 }], "referrerHostname")[0].cle).toBe("(direct)");
    expect(lignes(null, "day")).toEqual([]);
  });
});
