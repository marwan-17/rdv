import { NextResponse } from "next/server";
import type { EmailOtpType } from "@supabase/supabase-js";
import { supabaseServer } from "@/lib/supabase/server";

/*
 * Retour de connexion :
 *  - Google (OAuth) : ?code=…
 *  - lien de l'e-mail (si la personne clique au lieu de taper le code) : ?token_hash=…&type=…
 */
export async function GET(req: Request) {
  const url = new URL(req.url);
  const code = url.searchParams.get("code");
  const tokenHash = url.searchParams.get("token_hash");
  const type = url.searchParams.get("type") as EmailOtpType | null;
  const suite = url.searchParams.get("suite");
  const destination = suite && suite.startsWith("/") && !suite.startsWith("//") ? suite : "/espace";

  const supabase = await supabaseServer();
  let ok = false;
  if (code) ok = !(await supabase.auth.exchangeCodeForSession(code)).error;
  else if (tokenHash && type) ok = !(await supabase.auth.verifyOtp({ token_hash: tokenHash, type })).error;

  return NextResponse.redirect(new URL(ok ? destination : "/connexion?erreur=lien", url.origin));
}
