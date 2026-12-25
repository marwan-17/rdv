import { NextResponse } from "next/server";
import { salonDuGerant, lireBilling } from "@/lib/abonnement";
import { stripe, stripeActif } from "@/lib/stripe";

/** Portail client Stripe : carte bancaire, factures, résiliation. */
export async function POST(req: Request) {
  const g = await salonDuGerant();
  if (!g) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 403 });
  if (!stripeActif()) return NextResponse.json({ erreur: "STRIPE_ABSENT" }, { status: 503 });
  const bi = await lireBilling(g.salon.id);
  if (!bi?.stripe_customer_id) return NextResponse.json({ erreur: "PAS_D_ABONNEMENT" }, { status: 404 });
  const s = await stripe<{ url: string }>("billing_portal/sessions", {
    customer: bi.stripe_customer_id,
    return_url: `${new URL(req.url).origin}/espace/reglages/abonnement`,
    ...(process.env.STRIPE_PORTAL_CONFIG ? { configuration: process.env.STRIPE_PORTAL_CONFIG } : {}),
  });
  return NextResponse.json({ url: s.url });
}
