"use client";
import { supabaseBrowser } from "@/lib/supabase/client";
import { addDays, parisToDate, parisDay } from "@/lib/time";
import type { Api, Contexte, Ligne, Membre, Prestation, Rdv } from "./types";

const COLONNES_RDV = "id, member_id, service_id, customer_id, starts_at, ends_at, service_title, price_cents, status, source, notes, created_at, customers(first_name, last_name, phone, email)";
const COLONNES_MEMBRE = "id, first_name, role, slug, email, invite_status, bookable, active, custom_hours, user_id, position";

function ok<T>(r: { data: T | null; error: { message: string } | null }): T {
  if (r.error) throw new Error(r.error.message);
  return r.data as T;
}

/** Accès réel : tout passe par les droits Supabase (RLS) et les fonctions de la migration 0005. */
const synchroOffre = () => fetch("/api/abonnement/synchro", { method: "POST" }).catch(() => {});

export function apiSupabase(ctx: Contexte): Api {
  const sb = supabaseBrowser();
  const b = ctx.salon.id;
  return {
    async rdvEntre(debut, fin) {
      let q = sb.from("appointments").select(COLONNES_RDV).eq("business_id", b)
        .gte("starts_at", parisToDate(debut, "00:00").toISOString())
        .lt("starts_at", parisToDate(addDays(fin, 1), "00:00").toISOString())
        .order("starts_at");
      if (!ctx.gerant) q = q.eq("member_id", ctx.moi.id);
      return ok(await q.returns<Rdv[]>()) ?? [];
    },
    async creneaux(service, membre, debut, jours) {
      return ok(await sb.rpc("creneaux_equipe", { b, p_service: service, p_member: membre, p_debut: debut, p_jours: jours })) ?? [];
    },
    async ajouterRdv(p) {
      ok(await sb.rpc("ajouter_rdv", { b, p_service: p.service, p_member: p.membre, p_starts: p.starts_at,
        p_first_name: p.prenom, p_last_name: p.nom, p_phone: p.tel, p_source: p.source }));
    },
    async deplacerRdv(id, starts_at, membre) {
      ok(await sb.rpc("deplacer_rdv", { p_id: id, p_starts: starts_at, p_member: membre }));
    },
    async statutRdv(id, statut) {
      ok(await sb.from("appointments").update({ status: statut }).eq("id", id));
    },
    async historique(client) {
      return ok(await sb.rpc("historique_client", { p_customer: client }));
    },
    async absences() {
      let q = sb.from("absences").select("id, member_id, starts_at, ends_at, reason").eq("business_id", b)
        .gte("ends_at", new Date().toISOString()).order("starts_at");
      if (!ctx.gerant) q = q.or(`member_id.eq.${ctx.moi.id},member_id.is.null`);
      return ok(await q) ?? [];
    },
    async ajouterAbsence(a) {
      ok(await sb.from("absences").insert({ ...a, business_id: b }));
    },
    async supprimerAbsence(id) {
      ok(await sb.from("absences").delete().eq("id", id));
    },
    async horairesSalon() {
      return (ok(await sb.rpc("horaires_salon", { b })) as Ligne[]) ?? [];
    },
    async reglerHorairesSalon(l) {
      ok(await sb.rpc("regler_horaires_salon", { b, h: l }));
    },
    async horairesMembre(membre) {
      const r = ok(await sb.from("member_hours").select("weekday, starts, ends").eq("member_id", membre).order("weekday").order("starts"));
      return (r ?? []).map((x: Ligne) => ({ weekday: x.weekday, starts: x.starts.slice(0, 5), ends: x.ends.slice(0, 5) }));
    },
    async reglerHorairesMembre(membre, l) {
      ok(await sb.rpc("regler_horaires_membre", { p_member: membre, h: l }));
    },
    async majSalon(p) {
      ok(await sb.from("businesses").update(p).eq("id", b));
    },
    async ajouterPrestation(p) {
      return { ...ok(await sb.from("services").insert({ ...p, business_id: b }).select("id, title, duration_min, price_cents, position, active").single<Prestation>()), membres: [] };
    },
    async majPrestation(id, p) {
      ok(await sb.from("services").update(p).eq("id", id));
    },
    async retirerPrestation(id) {
      ok(await sb.from("services").update({ active: false }).eq("id", id));
    },
    async membresPrestation(id, membres) {
      if (!membres.length) throw new Error("NO_MEMBER");
      ok(await sb.from("service_members").delete().eq("service_id", id).not("member_id", "in", `(${membres.join(",")})`));
      ok(await sb.from("service_members").upsert(membres.map((m) => ({ service_id: id, member_id: m })), { onConflict: "service_id,member_id", ignoreDuplicates: true }));
    },
    async ajouterMembre(prenom, email) {
      const id = ok(await sb.rpc("ajouter_membre", { b, p_first_name: prenom, p_email: email || null })) as string;
      await synchroOffre();
      return ok(await sb.from("members").select(COLONNES_MEMBRE).eq("id", id).single<Membre>());
    },
    async majMembre(id, p) {
      ok(await sb.from("members").update(p).eq("id", id));
      if ("bookable" in p) await synchroOffre();
    },
    async retirerMembre(id) {
      ok(await sb.rpc("retirer_membre", { p_member: id }));
      await synchroOffre();
    },
    async inviter(membre, email) {
      const r = await fetch("/api/equipe/inviter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ membre, email }) });
      const j = await r.json();
      if (!r.ok) throw new Error(j.erreur ?? "ERREUR");
      return j;
    },
    async clients() {
      return ok(await sb.rpc("clients_salon", { b })) ?? [];
    },
    async majNoteClient(id, note) {
      ok(await sb.from("customers").update({ note }).eq("id", id));
    },
    async rdvClient(id) {
      return ok(await sb.from("appointments").select(COLONNES_RDV).eq("customer_id", id).order("starts_at", { ascending: false }).limit(50).returns<Rdv[]>()) ?? [];
    },
    async stats(debut, fin, membre) {
      let v = sb.from("page_views").select("day, views").eq("business_id", b).gte("day", debut).lte("day", fin);
      v = membre ? v.eq("member_id", membre) : v.is("member_id", null);
      let r = sb.from("appointments").select("created_at").eq("business_id", b).eq("source", "web")
        .gte("created_at", parisToDate(debut, "00:00").toISOString()).lt("created_at", parisToDate(addDays(fin, 1), "00:00").toISOString()).limit(5000);
      if (membre) r = r.eq("member_id", membre);
      const [vues, resas] = await Promise.all([v, r]);
      const lv = (ok(vues) ?? []) as { day: string; views: number }[];
      const lr = (ok(resas) ?? []) as { created_at: string }[];
      const parJour: { jour: string; vues: number; reservations: number }[] = [];
      for (let j = debut; j <= fin && parJour.length < 400; j = addDays(j, 1)) parJour.push({ jour: j, vues: 0, reservations: 0 });
      const idx = new Map(parJour.map((x, i) => [x.jour, i]));
      for (const x of lv) { const i = idx.get(x.day); if (i !== undefined) parJour[i].vues += x.views; }
      for (const x of lr) { const i = idx.get(parisDay(new Date(x.created_at))); if (i !== undefined) parJour[i].reservations += 1; }
      return { vues: lv.reduce((s2, x) => s2 + x.views, 0), reservations: lr.length, parJour };
    },
    notifier(evenement, id, ancien) {
      fetch("/api/notifier", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ evenement, id, ancien }) }).catch(() => {});
    },
    async envoyerPhoto(f) {
      const chemin = `${b}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      ok(await sb.storage.from("photos").upload(chemin, f, { contentType: "image/jpeg", upsert: false }));
      return sb.storage.from("photos").getPublicUrl(chemin).data.publicUrl;
    },
  };
}
