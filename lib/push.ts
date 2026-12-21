import { connect } from "node:http2";
import { createPrivateKey, sign } from "node:crypto";
import { supabaseAdmin } from "@/lib/supabase/admin";

/*
 * Notifications push vers l'appli iPhone (Apple Push Notification service).
 * Variables Vercel : APNS_KEY (contenu du fichier .p8, collé par marwan ; APNS_KEY_P8 accepté aussi),
 * APNS_KEY_ID (10 caractères), APNS_TEAM_ID et APNS_BUNDLE_ID (valeurs par défaut ci-dessous).
 * Les builds TestFlight et App Store utilisent le serveur « production » d'Apple ;
 * APNS_SANDBOX=1 seulement pour une appli lancée depuis Xcode.
 */

export type Pref = "nouveau" | "annulation" | "infos";
export type Notif = { titre: string; texte: string; lien?: string };

const equipe = () => process.env.APNS_TEAM_ID || "4Y96LW8QH5";
const bundle = () => process.env.APNS_BUNDLE_ID || "app.gordv.espace";

function clePrivee(): string | null {
  let k = (process.env.APNS_KEY || process.env.APNS_KEY_P8 || "").trim().replace(/\\n/g, "\n");
  if (!k) return null;
  if (!k.includes("BEGIN")) {
    const corps = k.replace(/\s+/g, "").match(/.{1,64}/g)?.join("\n") ?? "";
    k = `-----BEGIN PRIVATE KEY-----\n${corps}\n-----END PRIVATE KEY-----`;
  }
  return k;
}

export const pushActif = () => Boolean(clePrivee() && process.env.APNS_KEY_ID && process.env.SUPABASE_SECRET_KEY);

const b64url = (b: Buffer | string) => Buffer.from(b).toString("base64url");

// Apple accepte un même jeton d'authentification pendant 1 h ; on le renouvelle toutes les 40 min.
let jwt: { valeur: string; cree: number } | null = null;
export function jetonApple(maintenant = Date.now()): string {
  if (jwt && maintenant - jwt.cree < 40 * 60_000) return jwt.valeur;
  const entete = b64url(JSON.stringify({ alg: "ES256", kid: process.env.APNS_KEY_ID }));
  const charge = b64url(JSON.stringify({ iss: equipe(), iat: Math.floor(maintenant / 1000) }));
  const signature = sign("sha256", Buffer.from(`${entete}.${charge}`), { key: createPrivateKey(clePrivee()!), dsaEncoding: "ieee-p1363" });
  jwt = { valeur: `${entete}.${charge}.${b64url(signature)}`, cree: maintenant };
  return jwt.valeur;
}

type Reponse = { token: string; statut: number; raison?: string };

/** Envoie une notification à plusieurs téléphones sur une seule connexion HTTP/2. */
async function envoyerApple(tokens: string[], n: Notif): Promise<Reponse[]> {
  if (!tokens.length) return [];
  const hote = process.env.APNS_SANDBOX === "1" ? "https://api.sandbox.push.apple.com" : "https://api.push.apple.com";
  const client = connect(hote);
  client.on("error", (e) => console.error("APNs connexion", e.message));
  const corps = JSON.stringify({ aps: { alert: { title: n.titre, body: n.texte }, sound: "default" }, lien: n.lien });
  const auth = `bearer ${jetonApple()}`;
  try {
    return await Promise.all(tokens.map((token) => new Promise<Reponse>((ok) => {
      const req = client.request({
        ":method": "POST", ":path": `/3/device/${token}`, authorization: auth,
        "apns-topic": bundle(), "apns-push-type": "alert", "apns-priority": "10", "content-type": "application/json",
      });
      let statut = 0; let texte = "";
      req.setEncoding("utf8");
      req.on("response", (h) => { statut = Number(h[":status"]); });
      req.on("data", (d) => { texte += d; });
      req.on("end", () => { let raison: string | undefined; try { raison = texte ? JSON.parse(texte).reason : undefined; } catch { /* vide */ } ok({ token, statut, raison }); });
      req.on("error", (e) => ok({ token, statut: 0, raison: e.message }));
      req.setTimeout(10_000, () => { req.close(); ok({ token, statut: 0, raison: "timeout" }); });
      req.end(corps);
    })));
  } finally {
    client.close();
  }
}

/** Jeton refusé pour de bon par Apple : appli désinstallée, ou jeton d'un autre environnement. */
export const jetonMort = (r: Reponse) => r.statut === 410 || (r.statut === 400 && ["BadDeviceToken", "DeviceTokenNotForTopic"].includes(r.raison ?? ""));

/** Envoie aux téléphones des comptes donnés qui ont laissé ce type d'alerte activé. Renvoie le nombre de téléphones touchés. */
export async function pousser(userIds: string[], pref: Pref | null, n: Notif) {
  if (!pushActif() || !userIds.length) return 0;
  const admin = supabaseAdmin();
  const { data, error } = await admin.from("push_tokens").select("token, prefs").in("user_id", [...new Set(userIds)]).eq("plateforme", "ios");
  if (error) { console.error("push_tokens", error.message); return 0; }
  const tokens = (data ?? []).filter((l) => !pref || (l.prefs as Record<string, boolean> | null)?.[pref] !== false).map((l) => l.token as string);
  const reponses = await envoyerApple(tokens, n).catch((e) => { console.error("APNs", e); return [] as Reponse[]; });
  const morts = reponses.filter(jetonMort).map((r) => r.token);
  if (morts.length) await admin.from("push_tokens").delete().in("token", morts);
  for (const r of reponses) if (r.statut !== 200 && !jetonMort(r)) console.error("APNs refus", r.statut, r.raison);
  return reponses.filter((r) => r.statut === 200).length;
}
