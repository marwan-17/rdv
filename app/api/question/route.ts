import { createHash, randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { envoyerEmail } from "@/lib/emails/envoi";
import { questionSite } from "@/lib/emails/modeles";
import { CONTACT } from "@/lib/site/contenu";
import { lireQuestion } from "@/lib/site/question";
import { supabaseAdmin } from "@/lib/supabase/admin";

/**
 * Formulaire « Une question ? » de l'accueil : envoie la demande à contact@go-rdv.app (répondre = écrire à la personne).
 * Anti-robots : champ piège, délai minimum, 5 demandes par heure et par adresse IP, 40 par heure en tout.
 * Le compteur utilise email_log (kind « question ») avec une empreinte de l'adresse IP, sans les coordonnées.
 */
export async function POST(req: Request) {
  const c = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!c || typeof c !== "object") return NextResponse.json({ erreur: "BAD_REQUEST" }, { status: 400 });
  const lu = lireQuestion(c);
  if ("robot" in lu) return NextResponse.json({ ok: true });
  if ("erreur" in lu) return NextResponse.json({ erreur: lu.erreur }, { status: 400 });

  const ip = req.headers.get("x-real-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "";
  const empreinte = createHash("sha256").update(`${process.env.SUPABASE_SECRET_KEY ?? ""}|${new Date().toISOString().slice(0, 10)}|${ip}`).digest("hex").slice(0, 24);
  const sb = supabaseAdmin();
  const depuis = new Date(Date.now() - 3_600_000).toISOString();
  const compte = () => sb.from("email_log").select("id", { count: "exact", head: true }).eq("kind", "question").gte("created_at", depuis);
  const [total, meme] = await Promise.all([compte(), compte().like("cle", `${empreinte}:%`)]);
  if ((total.count ?? 0) >= 40 || (meme.count ?? 0) >= 5) return NextResponse.json({ erreur: "TROP" }, { status: 429 });
  const { error } = await sb.from("email_log").insert({ kind: "question", cle: `${empreinte}:${randomUUID()}`, destinataire: CONTACT });
  if (error) console.error("question : journal", error.message);

  const envoye = await envoyerEmail(CONTACT, questionSite(lu.question), { repondreA: lu.question.email });
  if (!envoye) return NextResponse.json({ erreur: "ENVOI" }, { status: 502 });
  return NextResponse.json({ ok: true });
}
