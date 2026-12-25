import { NextResponse } from "next/server";

/** État de la configuration (présence des variables seulement, jamais leurs valeurs). */
export async function GET() {
  const noms = ["SUPABASE_SECRET_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_SALON", "STRIPE_PRICE_EQUIPE",
    "STRIPE_PORTAL_CONFIG", "SMTP_USER", "SMTP_PASS", "SMTP_FROM", "CRON_SECRET"];
  const etat: Record<string, boolean | string> = Object.fromEntries(noms.map((n) => [n, Boolean(process.env[n])]));

  // La clé secrète correspond-elle bien à la base utilisée par ce déploiement ?
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const cle = process.env.SUPABASE_SECRET_KEY;
  if (url && cle) {
    try {
      const r = await fetch(`${url}/auth/v1/admin/users?per_page=1`, { headers: cle.startsWith("sb_") ? { apikey: cle } : { apikey: cle, authorization: `Bearer ${cle}` }, cache: "no-store" });
      etat.cle_secrete_ok = r.ok;
    } catch {
      etat.cle_secrete_ok = false;
    }
  }
  const sk = process.env.STRIPE_SECRET_KEY ?? "";
  const wh = process.env.STRIPE_WEBHOOK_SECRET ?? "";
  etat.whsec_format_ok = /^whsec_/.test(wh);
  etat.stripe_mode = /^(sk|rk)_live_/.test(sk) ? "live" : /^(sk|rk)_test_/.test(sk) ? "test" : sk ? "inconnu" : "";
  if (etat.stripe_mode === "inconnu") {
    // Aide au diagnostic sans rien révéler : quel genre de valeur a été collé ?
    const t = sk.trim();
    etat.stripe_cle_genre = sk !== t && /^(sk|rk)_/.test(t) ? "clé secrète avec espaces autour"
      : /^pk_/.test(t) ? "clé PUBLIQUE (pk_) au lieu de la secrète"
      : /^whsec_/.test(t) ? "secret de webhook (whsec_) au lieu de la clé"
      : /^["']/.test(t) ? "valeur entre guillemets"
      : `autre (${t.length} caractères)`;
  }
  if (sk) {
    try {
      const r = await fetch("https://api.stripe.com/v1/prices/" + (process.env.STRIPE_PRICE_SALON ?? "x"), { headers: { authorization: `Bearer ${sk}` }, cache: "no-store" });
      etat.prix_stripe_ok = r.ok;
    } catch { etat.prix_stripe_ok = false; }
  }
  etat.base = url ? new URL(url).hostname.split(".")[0] : "";
  return NextResponse.json(etat, { headers: { "cache-control": "no-store" } });
}
