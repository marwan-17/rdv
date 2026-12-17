import { NextResponse } from "next/server";
import { enregistrerAbonnement, lireBilling } from "@/lib/abonnement";
import { notifierImpaye, notifierPaiement } from "@/lib/notifications";
import { signatureValide, stripe, type Abonnement } from "@/lib/stripe";

/*
 * Webhook Stripe (à créer dans Stripe : <site>/api/stripe/webhook) avec les événements
 * checkout.session.completed, customer.subscription.created, customer.subscription.updated,
 * customer.subscription.deleted, invoice.payment_failed, invoice.paid.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  const corps = await req.text();
  if (!secret || !signatureValide(corps, req.headers.get("stripe-signature"), secret)) {
    return NextResponse.json({ erreur: "signature" }, { status: 400 });
  }
  const evt = JSON.parse(corps) as { type: string; data: { object: Record<string, unknown> } };
  const o = evt.data.object;
  try {
    switch (evt.type) {
      case "checkout.session.completed": {
        if (o.mode === "subscription" && typeof o.subscription === "string") {
          const s = await stripe<Abonnement>(`subscriptions/${o.subscription}`);
          await enregistrerAbonnement(s, (o.client_reference_id as string) ?? undefined);
        }
        break;
      }
      case "customer.subscription.created":
      case "customer.subscription.updated":
      case "customer.subscription.deleted":
        await enregistrerAbonnement(o as unknown as Abonnement);
        break;
      case "invoice.payment_failed":
      case "invoice.paid": {
        const sub = (o.subscription ?? (o.parent as { subscription_details?: { subscription?: string } } | undefined)?.subscription_details?.subscription) as string | undefined;
        if (!sub) break;
        const s = await stripe<Abonnement>(`subscriptions/${sub}`);
        await enregistrerAbonnement(s);
        const b = s.metadata?.business_id ?? (await lireBillingParAbonnement(s.id));
        if (!b) break;
        const origine = new URL(req.url).origin;
        if (evt.type === "invoice.paid" && Number(o.amount_paid) > 0) {
          const bi = await lireBilling(b);
          await notifierPaiement(b, { id: String(o.id), montant: Number(o.amount_paid), premier: o.billing_reason === "subscription_create",
            lien: String(o.hosted_invoice_url ?? ""), offre: bi?.plan ?? "salon" }, origine);
        }
        if (evt.type === "invoice.payment_failed") await notifierImpaye(b, "echec", String(o.id), Number(o.amount_due ?? 0), origine);
        break;
      }
    }
  } catch (e) {
    console.error("webhook stripe", evt.type, e);
    return NextResponse.json({ erreur: "traitement" }, { status: 500 }); // Stripe réessaiera
  }
  return NextResponse.json({ recu: true });
}

async function lireBillingParAbonnement(sub: string): Promise<string | undefined> {
  const { supabaseAdmin } = await import("@/lib/supabase/admin");
  const { data } = await supabaseAdmin().from("billing").select("business_id").eq("stripe_subscription_id", sub).maybeSingle();
  return data?.business_id;
}
