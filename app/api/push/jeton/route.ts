import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";

/*
 * Jeton de notifications du téléphone (appli iPhone), relié au compte connecté.
 * POST { token, plateforme } : enregistre ; GET ?token= : réglages ; PATCH { token, prefs } : change les réglages.
 * Le jeton est aussi gardé dans un cookie pour l'oublier à la déconnexion.
 */
const COOKIE_PUSH = "gordv_push";
const JETON = /^[0-9a-fA-F]{32,200}$/;
const DEFAUT = { nouveau: true, annulation: true, infos: true };

async function compte() {
  const sb = await supabaseServer();
  const { data } = await sb.auth.getUser();
  return data.user?.id ?? null;
}

export async function POST(req: Request) {
  const uid = await compte();
  if (!uid) return NextResponse.json({ erreur: "AUTH" }, { status: 401 });
  const corps = await req.json().catch(() => ({}));
  const token = String(corps.token ?? "");
  const plateforme = corps.plateforme === "android" ? "android" : "ios";
  if (!JETON.test(token)) return NextResponse.json({ erreur: "BAD_REQUEST" }, { status: 400 });
  const admin = supabaseAdmin();
  const { data: avant } = await admin.from("push_tokens").select("user_id, prefs").eq("token", token).maybeSingle();
  // Un autre compte se connecte sur ce téléphone : on repart des réglages par défaut.
  const prefs = avant && avant.user_id === uid ? avant.prefs : DEFAUT;
  const { error } = await admin.from("push_tokens").upsert({ token, user_id: uid, plateforme, prefs, updated_at: new Date().toISOString() });
  if (error) { console.error("push_tokens", error.message); return NextResponse.json({ erreur: "DB" }, { status: 500 }); }
  (await cookies()).set(COOKIE_PUSH, token, { httpOnly: true, secure: true, sameSite: "lax", path: "/", maxAge: 60 * 60 * 24 * 400 });
  return NextResponse.json({ ok: true, prefs });
}

export async function GET(req: Request) {
  const uid = await compte();
  if (!uid) return NextResponse.json({ erreur: "AUTH" }, { status: 401 });
  const token = new URL(req.url).searchParams.get("token") ?? (await cookies()).get(COOKIE_PUSH)?.value ?? "";
  const { data } = await supabaseAdmin().from("push_tokens").select("prefs").eq("token", token).eq("user_id", uid).maybeSingle();
  return NextResponse.json({ inscrit: Boolean(data), prefs: { ...DEFAUT, ...(data?.prefs ?? {}) } });
}

export async function PATCH(req: Request) {
  const uid = await compte();
  if (!uid) return NextResponse.json({ erreur: "AUTH" }, { status: 401 });
  const corps = await req.json().catch(() => ({}));
  const token = String(corps.token ?? (await cookies()).get(COOKIE_PUSH)?.value ?? "");
  const p = corps.prefs ?? {};
  const prefs = { nouveau: p.nouveau !== false, annulation: p.annulation !== false, infos: p.infos !== false };
  const { data, error } = await supabaseAdmin().from("push_tokens").update({ prefs, updated_at: new Date().toISOString() }).eq("token", token).eq("user_id", uid).select("token");
  if (error || !data?.length) return NextResponse.json({ erreur: "NOT_FOUND" }, { status: 404 });
  return NextResponse.json({ ok: true, prefs });
}
