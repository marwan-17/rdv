import { NextResponse } from "next/server";

/** État de la configuration (présence des variables seulement, jamais leurs valeurs). */
export function GET() {
  const noms = ["SUPABASE_SECRET_KEY", "STRIPE_SECRET_KEY", "STRIPE_WEBHOOK_SECRET", "STRIPE_PRICE_SALON", "STRIPE_PRICE_EQUIPE",
    "STRIPE_PORTAL_CONFIG", "SMTP_USER", "SMTP_PASS", "SMTP_FROM", "CRON_SECRET"];
  return NextResponse.json(Object.fromEntries(noms.map((n) => [n, Boolean(process.env[n])])), { headers: { "cache-control": "no-store" } });
}
