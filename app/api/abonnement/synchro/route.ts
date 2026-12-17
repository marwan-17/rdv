import { NextResponse } from "next/server";
import { salonDuGerant, synchroniserOffre } from "@/lib/abonnement";
import { stripeActif } from "@/lib/stripe";

/** Appelé après un ajout ou un retrait de barbier : bon prix, au prorata. */
export async function POST(req: Request) {
  const g = await salonDuGerant();
  if (!g) return NextResponse.json({ erreur: "FORBIDDEN" }, { status: 403 });
  if (!stripeActif() || !process.env.SUPABASE_SECRET_KEY) return NextResponse.json({ plan: null });
  try {
    return NextResponse.json((await synchroniserOffre(g.salon.id, new URL(req.url).origin)) ?? { plan: null });
  } catch (e) {
    console.error("synchro offre", e);
    return NextResponse.json({ erreur: "STRIPE" }, { status: 502 });
  }
}
