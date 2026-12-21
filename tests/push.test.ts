import { describe, expect, it, beforeAll } from "vitest";
import { generateKeyPairSync, verify } from "node:crypto";

const { privateKey, publicKey } = generateKeyPairSync("ec", { namedCurve: "prime256v1" });
const pem = privateKey.export({ type: "pkcs8", format: "pem" }).toString();

describe("push APNs", () => {
  beforeAll(() => {
    // Comme collé dans Vercel : sans les lignes BEGIN/END, sur plusieurs lignes.
    process.env.APNS_KEY = pem.replace(/-----[A-Z ]+-----/g, "").trim();
    process.env.APNS_KEY_ID = "ABCDE12345";
  });

  it("signe un jeton ES256 valide pour Apple", async () => {
    const { jetonApple } = await import("@/lib/push");
    const j = jetonApple(1_800_000_000_000);
    const [h, p, s] = j.split(".");
    expect(JSON.parse(Buffer.from(h, "base64url").toString())).toEqual({ alg: "ES256", kid: "ABCDE12345" });
    expect(JSON.parse(Buffer.from(p, "base64url").toString())).toEqual({ iss: "4Y96LW8QH5", iat: 1_800_000_000 });
    expect(verify("sha256", Buffer.from(`${h}.${p}`), { key: publicKey, dsaEncoding: "ieee-p1363" }, Buffer.from(s, "base64url"))).toBe(true);
  });

  it("repère les jetons de téléphone morts", async () => {
    const { jetonMort } = await import("@/lib/push");
    expect(jetonMort({ token: "a", statut: 410 })).toBe(true);
    expect(jetonMort({ token: "a", statut: 400, raison: "BadDeviceToken" })).toBe(true);
    expect(jetonMort({ token: "a", statut: 429, raison: "TooManyRequests" })).toBe(false);
  });
});
