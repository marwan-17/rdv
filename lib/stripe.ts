import { createHmac, timingSafeEqual } from "node:crypto";

/*
 * Stripe par son API REST (pas de SDK). Variables Vercel, collées par marwan :
 * STRIPE_SECRET_KEY, STRIPE_WEBHOOK_SECRET, STRIPE_PRICE_SALON, STRIPE_PRICE_EQUIPE,
 * et STRIPE_PORTAL_CONFIG (facultatif : configuration du portail client).
 */
export const stripeActif = () => Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_SALON && process.env.STRIPE_PRICE_EQUIPE);

export type Plan = "salon" | "equipe";
export const SEUIL_EQUIPE = 4;
export const planPour = (n: number): Plan => (n >= SEUIL_EQUIPE ? "equipe" : "salon");
export const prixPour = (p: Plan) => (p === "equipe" ? process.env.STRIPE_PRICE_EQUIPE! : process.env.STRIPE_PRICE_SALON!);
export const planDuPrix = (prix: string | undefined): Plan | null =>
  prix === process.env.STRIPE_PRICE_EQUIPE ? "equipe" : prix === process.env.STRIPE_PRICE_SALON ? "salon" : null;

/** Aplatit { a: { b: 1 }, c: [x] } en a[b]=1&c[0]=x (format attendu par Stripe). */
function formulaire(obj: Record<string, unknown>, prefixe = "", out = new URLSearchParams()): URLSearchParams {
  for (const [k, v] of Object.entries(obj)) {
    if (v === undefined || v === null) continue;
    const cle = prefixe ? `${prefixe}[${k}]` : k;
    if (typeof v === "object") formulaire(v as Record<string, unknown>, cle, out);
    else out.append(cle, String(v));
  }
  return out;
}

export async function stripe<T = Record<string, unknown>>(chemin: string, params?: Record<string, unknown>, methode?: "GET" | "POST" | "DELETE"): Promise<T> {
  const m = methode ?? (params ? "POST" : "GET");
  const corps = params ? formulaire(params) : undefined;
  const url = `https://api.stripe.com/v1/${chemin}${m === "GET" && corps ? `?${corps}` : ""}`;
  const r = await fetch(url, {
    method: m,
    headers: { authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`, ...(m === "POST" ? { "content-type": "application/x-www-form-urlencoded" } : {}) },
    body: m === "POST" ? corps : undefined,
    cache: "no-store",
  });
  const j = await r.json();
  if (!r.ok) throw new Error(`Stripe ${r.status} : ${j?.error?.message ?? "erreur"}`);
  return j as T;
}

/** Vérifie l'en-tête Stripe-Signature (HMAC SHA-256, 5 min de tolérance). */
export function signatureValide(corps: string, entete: string | null, secret: string, maintenant = Date.now()): boolean {
  if (!entete) return false;
  const parts = Object.fromEntries(entete.split(",").map((p) => p.split("=") as [string, string]).filter((p) => p.length === 2).map(([k, v]) => [k, v]));
  const t = Number(parts.t);
  const v1s = entete.split(",").filter((p) => p.startsWith("v1=")).map((p) => p.slice(3));
  if (!t || !v1s.length || Math.abs(maintenant / 1000 - t) > 300) return false;
  const attendu = createHmac("sha256", secret).update(`${t}.${corps}`).digest("hex");
  return v1s.some((v) => v.length === attendu.length && timingSafeEqual(Buffer.from(v), Buffer.from(attendu)));
}

export type Abonnement = {
  id: string; status: string; customer: string; metadata?: { business_id?: string };
  current_period_end?: number; cancel_at_period_end?: boolean;
  items: { data: { id: string; price: { id: string }; current_period_end?: number }[] };
};

export function finDePeriode(s: Abonnement): string | null {
  const t = s.items?.data?.[0]?.current_period_end ?? s.current_period_end;
  return t ? new Date(t * 1000).toISOString() : null;
}
