import { NextResponse } from "next/server";
import { enregistrerAbonnement } from "@/lib/abonnement";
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
        if (sub) await enregistrerAbonnement(await stripe<Abonnement>(`subscriptions/${sub}`));
        break;
      }
    }
  } catch (e) {
    console.error("webhook stripe", evt.type, e);
    return NextResponse.json({ erreur: "traitement" }, { status: 500 }); // Stripe réessaiera
  }
  return NextResponse.json({ recu: true });
}
