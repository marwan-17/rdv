import { supabaseAdmin } from "@/lib/supabase/admin";
import { fmtPrice } from "@/lib/time";
import { envoyerEmail, emailsActifs } from "@/lib/emails/envoi";
import {
  alerteAdminAbonnement, alerteAdminBrouillon, annulationMembre, changementOffre, confirmationRdv, impaye, nouveauRdvMembre, paiementRecu, rappelVeille, rdvAnnule, rdvModifie,
  type EvenementAbonnement, type Rdv as RdvEmail, type Salon as SalonEmail,
} from "@/lib/emails/modeles";
import type { Email } from "@/lib/emails/layout";
import { pousser, pushActif, type Notif, type Pref } from "@/lib/push";

/*
 * E-mails automatiques. Chaque envoi est noté dans email_log (kind + clé unique) :
 * un même événement ne part jamais deux fois, même si la page est rechargée.
 */

type Ligne = {
  id: string; business_id: string; member_id: string; starts_at: string; ends_at: string; status: string; source: string;
  service_title: string; price_cents: number | null; manage_token: string;
  customers: { first_name: string; last_name: string; phone: string | null; email: string | null } | null;
  members: { first_name: string; email: string | null; user_id: string | null; role: string } | null;
  businesses: { name: string; slug: string; address: string; city: string; phone: string; email: string; options: { alerts?: { email?: boolean } } } | null;
};

const COLONNES = "id, business_id, member_id, starts_at, ends_at, status, source, service_title, price_cents, manage_token, customers(first_name, last_name, phone, email), members(first_name, email, user_id, role), businesses(name, slug, address, city, phone, email, options)";

export const notificationsActives = () => emailsActifs() && Boolean(process.env.SUPABASE_SECRET_KEY);

async function une(kind: string, cle: string, businessId: string | null, a: string | null | undefined, e: () => Email) {
  if (!a) return false;
  const admin = supabaseAdmin();
  const { error } = await admin.from("email_log").insert({ kind, cle, business_id: businessId, destinataire: a });
  if (error) { if (error.code !== "23505") console.error("email_log", kind, error.message); return false; } // 23505 = déjà envoyé
  const ok = await envoyerEmail(a, e());
  if (!ok) await admin.from("email_log").delete().eq("kind", kind).eq("cle", cle); // on retentera
  return ok;
}

async function lire(par: { id?: string; token?: string }): Promise<Ligne | null> {
  let q = supabaseAdmin().from("appointments").select(COLONNES);
  q = par.id ? q.eq("id", par.id) : q.eq("manage_token", par.token ?? "-");
  const { data, error } = await q.maybeSingle<Ligne>();
  if (error) console.error("notifications : lecture du rendez-vous", error.message);
  return data ?? null;
}

function salonEmail(r: Ligne): SalonEmail {
  const b = r.businesses!;
  return { nom: b.name, adresse: [b.address, b.city].filter(Boolean).join(", "), telephone: b.phone };
}
function rdvEmail(r: Ligne, debut = r.starts_at): RdvEmail {
  return { debut, prestation: r.service_title, membre: r.members?.first_name ?? "", prix: r.price_cents,
    dureeMin: Math.round((new Date(r.ends_at).getTime() - new Date(r.starts_at).getTime()) / 60000) };
}
const nomClient = (r: Ligne) => `${r.customers?.first_name ?? ""} ${r.customers?.last_name ?? ""}`.trim() || "Un client";

/** Qui reçoit les alertes du salon : le barbier concerné (s'il a un e-mail) et le gérant, si les alertes e-mail sont actives. */
async function destinatairesEquipe(r: Ligne): Promise<string[]> {
  if (r.businesses?.options?.alerts?.email === false) return [];
  const { data } = await supabaseAdmin().from("members").select("email, role, id").eq("business_id", r.business_id).eq("active", true);
  const l = new Set<string>();
  for (const m of data ?? []) if (m.email && (m.role === "owner" || m.id === r.member_id)) l.add(m.email.toLowerCase());
  if (r.businesses?.email) l.add(r.businesses.email.toLowerCase());
  return [...l];
}

/** Comptes de l'équipe à prévenir sur leur téléphone : le gérant et le membre concerné. */
async function comptesEquipe(r: Ligne): Promise<string[]> {
  const { data } = await supabaseAdmin().from("members").select("user_id, role, id").eq("business_id", r.business_id).eq("active", true);
  return (data ?? []).filter((m) => m.user_id && (m.role === "owner" || m.id === r.member_id)).map((m) => m.user_id as string);
}

const quand = (iso: string) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

/** Push vers l'appli, une seule fois par événement (même journal que les e-mails). */
async function pushEquipe(r: Ligne, kind: string, cle: string, pref: Pref, n: Notif) {
  if (!pushActif()) return;
  const admin = supabaseAdmin();
  const { error } = await admin.from("email_log").insert({ kind, cle, business_id: r.business_id, destinataire: "push" });
  if (error) { if (error.code !== "23505") console.error("email_log", kind, error.message); return; }
  await pousser(await comptesEquipe(r), pref, n);
}

export type Evenement = "reservation" | "annulation_client" | "deplacement_client" | "annulation_salon" | "deplacement_salon";

export async function notifierRdv(evt: Evenement, par: { id?: string; token?: string }, origine: string, ancienDebut?: string) {
  if (!notificationsActives() && !pushActif()) { console.warn("notifications inactives (SMTP_* ou SUPABASE_SECRET_KEY manquante)"); return; }
  const r = await lire(par);
  if (!r || !r.businesses) { console.warn("notifierRdv : rendez-vous introuvable", evt); return; }
  await notifierTelephones(evt, r).catch((e) => console.error("push", e));
  if (!notificationsActives()) return;
  const salon = salonEmail(r);
  const lienGestion = `${origine}/rdv/${r.manage_token}`;
  const lienAgendaPro = `${origine}/espace/agenda`;
  const client = r.customers?.email;
  switch (evt) {
    case "reservation":
      if (r.status !== "confirmed") return;
      await une("confirmation", r.id, r.business_id, client, () => confirmationRdv({ salon, rdv: rdvEmail(r), lienGestion, lienAgenda: `${lienGestion}/agenda.ics` }));
      if (r.source === "web") for (const a of await destinatairesEquipe(r)) {
        await une("alerte_nouveau", `${r.id}:${a}`, r.business_id, a, () => nouveauRdvMembre({ salon, rdv: rdvEmail(r), client: nomClient(r), telephone: r.customers?.phone ?? "", lienAgenda: lienAgendaPro }));
      }
      break;
    case "annulation_client":
    case "annulation_salon":
      if (r.status !== "cancelled") return;
      await une("annulation", r.id, r.business_id, client, () => rdvAnnule({ salon, rdv: rdvEmail(r), parLeSalon: evt === "annulation_salon", lienReserver: `${origine}/${r.businesses!.slug}` }));
      if (evt === "annulation_client") for (const a of await destinatairesEquipe(r)) {
        await une("alerte_annulation", `${r.id}:${a}`, r.business_id, a, () => annulationMembre({ salon, rdv: rdvEmail(r), client: nomClient(r), lienAgenda: lienAgendaPro }));
      }
      break;
    case "deplacement_client":
    case "deplacement_salon":
      if (r.status !== "confirmed") return;
      await une("deplacement", `${r.id}:${r.starts_at}`, r.business_id, client, () => rdvModifie({ salon, rdv: rdvEmail(r), ancienDebut: ancienDebut ?? r.starts_at, lienGestion }));
      break;
  }
}

/** Notifications push de l'équipe : seulement pour ce que fait le client (le salon sait déjà ce qu'il a fait lui-même). */
async function notifierTelephones(evt: Evenement, r: Ligne) {
  const qui = nomClient(r);
  const avec = r.members?.first_name ? ` · avec ${r.members.first_name}` : "";
  const lien = `/espace/agenda?rdv=${r.id}&jour=${new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris" }).format(new Date(r.starts_at))}`;
  if (evt === "reservation" && r.status === "confirmed" && r.source === "web") {
    await pushEquipe(r, "push_nouveau", r.id, "nouveau", { titre: "Nouveau rendez-vous", texte: `${qui}, ${quand(r.starts_at)} · ${r.service_title}${avec}`, lien });
    await petitSucces(r).catch((e) => console.error("push succès", e));
  }
  else if (evt === "annulation_client" && r.status === "cancelled")
    await pushEquipe(r, "push_annulation", r.id, "annulation", { titre: "Rendez-vous annulé", texte: `${qui}, ${quand(r.starts_at)} · ${r.service_title}${avec}`, lien });
  else if (evt === "deplacement_client" && r.status === "confirmed")
    await pushEquipe(r, "push_deplacement", `${r.id}:${r.starts_at}`, "annulation", { titre: "Rendez-vous déplacé", texte: `${qui} : ${quand(r.starts_at)} · ${r.service_title}${avec}`, lien });
}

const PALIERS = [10, 25, 50, 100, 200];

/** « 10e réservation en ligne ce mois-ci ! » : au gérant, une fois par mois au plus (le premier palier atteint). */
async function petitSucces(r: Ligne) {
  if (!pushActif()) return;
  const mois = new Intl.DateTimeFormat("fr-CA", { timeZone: "Europe/Paris", year: "numeric", month: "2-digit" }).format(new Date()); // 2026-12
  const debut = new Date(`${mois}-01T00:00:00+01:00`).toISOString();
  const { count } = await supabaseAdmin().from("appointments").select("id", { count: "exact", head: true })
    .eq("business_id", r.business_id).eq("source", "web").gte("created_at", debut);
  if (!count || !PALIERS.includes(count)) return;
  await pushUneFois(r.business_id, "push_succes", `${r.business_id}:${mois}`, () => comptesGerants(r.business_id), "infos",
    { titre: `${count}e réservation en ligne ce mois-ci ! 🎉`, texte: `Vos clients réservent tout seuls sur votre page. Continuez à partager votre lien.`, lien: "/espace" });
}

/** Rappels de la veille : rendez-vous de demain (heure de Paris) avec un e-mail client. */
export async function envoyerRappels(origine: string, demain: { debut: string; fin: string }) {
  if (!notificationsActives()) return 0;
  const { data } = await supabaseAdmin().from("appointments").select(COLONNES).eq("status", "confirmed")
    .gte("starts_at", demain.debut).lt("starts_at", demain.fin).returns<Ligne[]>();
  let n = 0;
  for (const r of data ?? []) {
    if (!r.customers?.email || !r.businesses) continue;
    const b = r.businesses;
    const ok = await une("rappel", r.id, r.business_id, r.customers.email, () => rappelVeille({
      salon: salonEmail(r), rdv: rdvEmail(r), lienGestion: `${origine}/rdv/${r.manage_token}`,
      lienItineraire: b.address ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${b.name} ${b.address} ${b.city}`)}` : undefined,
    }));
    if (ok) n++;
  }
  return n;
}

async function gerant(businessId: string) {
  const admin = supabaseAdmin();
  const { data: b } = await admin.from("businesses").select("name, slug, address, city, phone, email").eq("id", businessId).maybeSingle();
  const { data: o } = await admin.from("members").select("email").eq("business_id", businessId).eq("role", "owner").eq("active", true).limit(1).maybeSingle();
  if (!b) return null;
  return { salon: { nom: b.name, adresse: [b.address, b.city].filter(Boolean).join(", "), telephone: b.phone } as SalonEmail, slug: b.slug as string, email: (o?.email ?? b.email) as string };
}

export async function notifierPaiement(businessId: string, facture: { id: string; montant: number; premier: boolean; lien: string; offre: "salon" | "equipe" }, origine: string) {
  if (!notificationsActives()) return;
  const g = await gerant(businessId);
  if (!g) return;
  await une("paiement", facture.id, businessId, g.email, () => paiementRecu({
    salon: g.salon, offre: facture.offre === "equipe" ? "Équipe" : "Salon", montant: facture.montant, premier: facture.premier,
    lienPage: `${origine}/${g.slug}`, lienFacture: facture.lien,
  }));
}

/** Gérant(s) du salon qui ont un compte (pour les notifications push). */
async function comptesGerants(businessId: string): Promise<string[]> {
  const { data } = await supabaseAdmin().from("members").select("user_id").eq("business_id", businessId).eq("role", "owner").eq("active", true).not("user_id", "is", null);
  return (data ?? []).map((m) => m.user_id as string);
}

/** Push « une seule fois » pour un événement du salon (même journal que les e-mails). */
async function pushUneFois(businessId: string, kind: string, cle: string, comptes: () => Promise<string[]>, pref: Pref | null, n: Notif) {
  if (!pushActif()) return;
  const { error } = await supabaseAdmin().from("email_log").insert({ kind, cle, business_id: businessId, destinataire: "push" });
  if (error) { if (error.code !== "23505") console.error("email_log", kind, error.message); return; }
  await pousser(await comptes(), pref, n);
}

// Pas de lien vers l'abonnement dans l'appli (règles Apple) : on renvoie vers le site, en texte.
const PUSH_IMPAYE = {
  echec: { titre: "Paiement refusé", texte: (m: string) => `Le prélèvement de ${m} n'est pas passé. Mettez à jour votre carte sur go-rdv.app pour éviter toute coupure.` },
  j7: { titre: "Réservations en pause", texte: () => "Votre abonnement n'est toujours pas réglé : vos clients ne peuvent plus réserver en ligne. Mettez à jour votre carte sur go-rdv.app." },
  j30: { titre: "Votre page est hors ligne", texte: () => "Sans paiement depuis 30 jours, votre page n'est plus visible. Mettez à jour votre carte sur go-rdv.app pour la remettre en ligne." },
};

export async function notifierImpaye(businessId: string, etape: "echec" | "j7" | "j30", cle: string, montant: number, origine: string) {
  const p = PUSH_IMPAYE[etape];
  await pushUneFois(businessId, `push_impaye_${etape}`, cle, () => comptesGerants(businessId), null,
    { titre: p.titre, texte: p.texte(fmtPrice(montant)), lien: "/espace" }).catch((e) => console.error("push impayé", e));
  if (!notificationsActives()) return;
  const g = await gerant(businessId);
  if (!g) return;
  await une(`impaye_${etape}`, cle, businessId, g.email, () => impaye({ salon: g.salon, etape, montant, lienPaiement: `${origine}/espace/reglages/abonnement` }));
}

export async function notifierChangementOffre(businessId: string, vers: "salon" | "equipe", nb: number, origine: string) {
  if (!notificationsActives()) return;
  const g = await gerant(businessId);
  if (!g) return;
  await une("offre", `${businessId}:${vers}:${new Date().toISOString().slice(0, 13)}`, businessId, g.email, () => changementOffre({
    salon: g.salon, vers: vers === "equipe" ? "Équipe" : "Salon", nbMembres: nb, lienAbonnement: `${origine}/espace/reglages/abonnement`,
  }));
}

/** Adresses des admins Go RDV (table admins + e-mail du compte). */
async function emailsAdmins(): Promise<string[]> {
  const admin = supabaseAdmin();
  const { data } = await admin.from("admins").select("user_id");
  const l: string[] = [];
  for (const a of data ?? []) {
    const { data: u } = await admin.auth.admin.getUserById(a.user_id);
    if (u?.user?.email) l.push(u.user.email.toLowerCase());
  }
  return l;
}

/** Alerte aux admins sur la vie des abonnements (une seule fois par événement, grâce à email_log). */
export async function notifierAdminAbonnement(businessId: string, evt: EvenementAbonnement, cle: string, offre: "salon" | "equipe" | null, fin?: string | null) {
  if (!notificationsActives()) return;
  const { data: b } = await supabaseAdmin().from("businesses").select("name").eq("id", businessId).maybeSingle();
  const origine = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://go-rdv.app").replace(/\/$/, "");
  for (const a of await emailsAdmins()) {
    await une(`admin_${evt}`, `${cle}:${a}`, businessId, a, () => alerteAdminAbonnement({
      salon: b?.name ?? "Un salon", offre: offre === "equipe" ? "Équipe" : offre === "salon" ? "Salon" : null, evt, fin,
      lienAdmin: `${origine}/admin/salon/${businessId}`,
    }));
  }
}

export type Brouillon = { id: string; nom: string; gerant: string; telephone: string; email: string; cree_le: string };

/** Salons créés mais jamais payés (ni offerts) : la liste « À relancer » de l'admin. */
export async function brouillonsARelancer(): Promise<Brouillon[]> {
  const admin = supabaseAdmin();
  const { data } = await admin.from("businesses").select("id, name, phone, email, created_at, members(first_name, email, role, active), billing(status)")
    .eq("status", "draft").order("created_at", { ascending: false }).limit(200);
  type L = { id: string; name: string; phone: string | null; email: string | null; created_at: string;
    members: { first_name: string; email: string | null; role: string; active: boolean }[] | null; billing: { status: string } | { status: string }[] | null };
  return ((data ?? []) as unknown as L[]).filter((b) => {
    const bi = Array.isArray(b.billing) ? b.billing[0] : b.billing;
    return !bi || !["active", "trialing", "offert"].includes(bi.status);
  }).map((b) => {
    const g = b.members?.find((m) => m.role === "owner" && m.active);
    return { id: b.id, nom: b.name, gerant: g?.first_name ?? "", telephone: b.phone ?? "", email: g?.email ?? b.email ?? "", cree_le: b.created_at };
  });
}

/** E-mail aux admins pour chaque brouillon créé il y a plus d'1 h (et moins de 3 jours), une seule fois par salon. */
export async function notifierBrouillons(origine: string) {
  if (!notificationsActives()) return 0;
  const maintenant = Date.now();
  const liste = (await brouillonsARelancer()).filter((b) => {
    const age = maintenant - new Date(b.cree_le).getTime();
    return age >= 3600000 && age <= 3 * 86400000;
  });
  const admins = liste.length ? await emailsAdmins() : [];
  let n = 0;
  for (const b of liste) for (const a of admins) {
    if (await une("admin_brouillon", `${b.id}:${a}`, b.id, a, () => alerteAdminBrouillon({
      salon: b.nom, gerant: b.gerant, telephone: b.telephone, email: b.email, creeLe: b.cree_le, lienAdmin: `${origine}/admin#a-relancer`,
    }))) n++;
  }
  return n;
}
