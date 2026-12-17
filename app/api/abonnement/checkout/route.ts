import { NextResponse } from "next/server";
import { salonDuGerant, lireBilling } from "@/lib/abonnement";
import { planPour, prixPour, stripe, stripeActif } from "@/lib/stripe";

/** « Payer et publier » : page de paiement Stripe pour l'abonnement du salon. */
export async function POST(req: Request) {
  const g = await salonDuGerant();
  if (!g) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 403 });
  // Préproduction sans Stripe branché : on publie directement (la réservation reste fermée sans abonnement).
  if (!stripeActif() || !process.env.SUPABASE_SECRET_KEY) return NextResponse.json({ sansStripe: true });

  const bi = await lireBilling(g.salon.id);
  if (bi && ["active", "trialing", "offert"].includes(bi.status)) return NextResponse.json({ dejaPaye: true });

  const { data: n } = await g.sb.rpc("nb_membres_factures", { b: g.salon.id });
  const origine = new URL(req.url).origin;
  const session = await stripe<{ url: string }>("checkout/sessions", {
    mode: "subscription",
    line_items: { 0: { price: prixPour(planPour(Number(n ?? 1))), quantity: 1 } },
    ...(bi?.stripe_customer_id ? { customer: bi.stripe_customer_id } : { customer_email: g.user.email }),
    client_reference_id: g.salon.id,
    subscription_data: { metadata: { business_id: g.salon.id }, description: g.salon.name },
    metadata: { business_id: g.salon.id },
    locale: "fr",
    allow_promotion_codes: "true",
    success_url: `${origine}/mise-en-place?paiement=ok`,
    cancel_url: `${origine}/mise-en-place`,
  });
  return NextResponse.json({ url: session.url });
}
