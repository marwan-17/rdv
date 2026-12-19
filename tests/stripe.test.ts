import { describe, expect, it } from "vitest";
import { createHmac } from "node:crypto";
import { planPour, signatureValide } from "@/lib/stripe";

describe("stripe", () => {
  it("offre selon la taille de l'équipe", () => {
    expect(planPour(1)).toBe("salon");
    expect(planPour(3)).toBe("salon");
    expect(planPour(4)).toBe("equipe");
  });
  it("vérifie la signature du webhook", () => {
    const corps = '{"id":"evt_1"}';
    const t = Math.floor(Date.now() / 1000);
    const sig = createHmac("sha256", "whsec_test").update(`${t}.${corps}`).digest("hex");
    expect(signatureValide(corps, `t=${t},v1=${sig}`, "whsec_test")).toBe(true);
    expect(signatureValide(corps + " ", `t=${t},v1=${sig}`, "whsec_test")).toBe(false);
    expect(signatureValide(corps, `t=${t - 1000},v1=${sig}`, "whsec_test")).toBe(false);
    expect(signatureValide(corps, null, "whsec_test")).toBe(false);
  });
});
