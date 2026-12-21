import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

export async function POST(req: Request) {
  const supabase = await supabaseServer();
  // Appli : ce téléphone ne reçoit plus les notifications du compte qui se déconnecte.
  const jar = await cookies();
  const jeton = jar.get("gordv_push")?.value;
  if (jeton && process.env.SUPABASE_SECRET_KEY) {
    await supabaseAdmin().from("push_tokens").delete().eq("token", jeton).then(undefined, () => undefined);
    jar.delete("gordv_push");
  }
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL("/connexion", req.url), { status: 303 });
}
