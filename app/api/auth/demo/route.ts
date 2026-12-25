import { NextResponse } from "next/server";
import { timingSafeEqual } from "node:crypto";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { EMAIL_DEMO } from "@/lib/appli";

/*
 * Compte de démonstration pour la vérification Apple (App Store) : le vérificateur ne reçoit pas nos e-mails,
 * il se connecte avec un code fixe. Ne marche QUE pour EMAIL_DEMO, avec DEMO_CODE (variable Vercel).
 * Le compte n'a accès qu'à un salon de démo non publié.
 */
const egal = (a: string, b: string) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

export async function POST(req: Request) {
  const demoEmail = EMAIL_DEMO;
  const demoCode = process.env.DEMO_CODE ?? "";
  const { email, code } = await req.json().catch(() => ({}));
  if (!demoEmail || demoCode.length < 6 || typeof email !== "string" || typeof code !== "string") return NextResponse.json({ demo: false });
  if (email.trim().toLowerCase() !== demoEmail || !egal(code.trim(), demoCode)) return NextResponse.json({ demo: false });
  const { data, error } = await supabaseAdmin().auth.admin.generateLink({ type: "magiclink", email: demoEmail });
  if (error || !data.properties?.hashed_token) return NextResponse.json({ demo: false, erreur: "LIEN" }, { status: 500 });
  const sb = await supabaseServer();
  const { error: e2 } = await sb.auth.verifyOtp({ token_hash: data.properties.hashed_token, type: "magiclink" });
  if (e2) return NextResponse.json({ demo: false, erreur: "VERIF" }, { status: 500 });
  return NextResponse.json({ demo: true });
}
