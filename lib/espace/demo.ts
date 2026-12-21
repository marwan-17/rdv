"use client";
import { addDays, parisDay, parisToDate, toMin, weekday, fromMin } from "@/lib/time";
import type { Absence, Api, Client, Contexte, Ligne, Membre, Rdv } from "./types";

/* Démo sans base : Maison Fade, deux barbiers, une journée bien remplie. Rien n'est enregistré. */

const HEURES: Ligne[] = [2, 3, 4, 5].flatMap((d) => [
  { weekday: d, starts: "09:00", ends: "12:00" }, { weekday: d, starts: "14:00", ends: "19:00" },
]).concat([{ weekday: 6, starts: "09:00", ends: "18:00" }]);

function membre(id: string, first_name: string, role: "owner" | "staff", invite: Membre["invite_status"], position: number, email: string | null): Membre {
  return { id, first_name, role, slug: first_name.toLowerCase(), email, invite_status: invite, bookable: true, active: true, custom_hours: false, user_id: invite === "accepted" ? id : null, position };
}

export function contexteDemo(qui: "gerant" | "barbier" = "gerant"): Contexte {
  const membres = [
    membre("m1", "Karim", "owner", "accepted", 0, "karim@maisonfade.fr"),
    membre("m2", "Yanis", "staff", qui === "barbier" ? "accepted" : "sent", 1, "yanis.b@gmail.com"),
    membre("m3", "Inès", "staff", "none", 2, "ines.r@gmail.com"),
  ];
  return {
    salon: {
      id: "demo", slug: "maison-fade", name: "Maison Fade", trade: "barbier", address: "8 rue Mercière", postal_code: "69002", city: "Lyon",
      phone: "0478123456", photos: ["/demo/maison-fade-1.jpg", "/demo/maison-fade-2.jpg", "/demo/maison-fade-3.jpg", "/demo/maison-fade-4.jpg"], socials: { instagram: "maisonfade" },
      google_review_url: null, min_notice_minutes: 60, booking_days: 30, cancel_notice_minutes: 120,
      options: { alerts: { email: true, push: true }, hours: HEURES }, status: "published",
    },
    moi: qui === "barbier" ? membres[1] : membres[0],
    gerant: qui === "gerant",
    membres,
    prestations: [
      { id: "s1", title: "Coupe homme", duration_min: 30, price_cents: 2000, position: 0, active: true },
      { id: "s2", title: "Coupe et barbe", duration_min: 45, price_cents: 3000, position: 1, active: true },
      { id: "s3", title: "Barbe", duration_min: 20, price_cents: 1500, position: 2, active: true },
      { id: "s4", title: "Dégradé", duration_min: 30, price_cents: 2200, position: 3, active: true },
      { id: "s5", title: "Coupe enfant", duration_min: 20, price_cents: 1500, position: 4, active: true },
    ],
    abonnement: { plan: "salon", status: "active", etat: "ok", current_period_end: parisToDate(addDays(parisDay(new Date()), 30), "00:00").toISOString() },
  };
}

const CLIENTS: [string, string, string][] = [
  ["Lucas", "Martin", "0612345678"], ["Adam", "K.", "0611223344"], ["Hugo", "P.", "0622334455"], ["Nolan", "D.", "0633445566"],
  ["Samir", "B.", "0644556677"], ["Ilyes", "M.", "0655667788"], ["Enzo", "L.", "0666778899"], ["Malik", "S.", "0677889900"],
  ["Thomas", "R.", "0688990011"], ["Rayan", "A.", "0699001122"], ["Sofiane", "T.", "0601020304"], ["Théo", "G.", "0605060708"],
];

function genererRdv(ctx: Contexte): Rdv[] {
  const auj = parisDay(new Date());
  const out: Rdv[] = [];
  let n = 0;
  // Planning type par membre : [heure, prestation]
  const plan: Record<string, [string, string][]> = {
    m1: [["09:00", "s1"], ["09:45", "s2"], ["11:15", "s1"], ["14:00", "s3"], ["15:00", "s2"], ["16:30", "s1"], ["17:30", "s1"]],
    m2: [["09:30", "s2"], ["10:30", "s2"], ["11:30", "s3"], ["14:30", "s1"], ["15:30", "s1"], ["16:15", "s2"]],
    m3: [["10:00", "s1"], ["11:00", "s3"], ["14:00", "s2"], ["17:00", "s1"]],
  };
  for (let j = -7; j <= 7; j++) {
    const jour = addDays(auj, j);
    if (!HEURES.some((h) => h.weekday === weekday(jour)) && j !== 0) continue;
    for (const [mid, lignes] of Object.entries(plan)) {
      lignes.forEach(([h, sid], i) => {
        if ((i + j + 7) % 5 === 4 && j !== 0) return; // quelques trous
        const s = ctx.prestations.find((p) => p.id === sid)!;
        const c = CLIENTS[(n++) % CLIENTS.length];
        // Aujourd'hui : on cale le planning autour de l'heure actuelle pour avoir un « prochain client ».
        const debut = parisToDate(jour, h);
        const fin = new Date(debut.getTime() + s.duration_min * 60000);
        out.push({
          id: `r${out.length}`, member_id: mid, service_id: s.id, customer_id: `c${(n - 1) % CLIENTS.length}`,
          starts_at: debut.toISOString(), ends_at: fin.toISOString(), service_title: s.title, price_cents: s.price_cents,
          status: j < 0 ? ((n % 9 === 0) ? "no_show" : "done") : "confirmed",
          source: n % 6 === 0 ? "phone" : "web", notes: "", created_at: new Date(Date.now() - 86400000 * 2).toISOString(),
          customers: { first_name: c[0], last_name: c[1], phone: "+33" + c[2].slice(1), email: null },
        });
      });
    }
  }
  return out;
}

const attendre = (ms = 150) => new Promise((r) => setTimeout(r, ms));

export function apiDemo(ctx: Contexte): Api {
  let rdv = genererRdv(ctx);
  let absences: Absence[] = [
    { id: "a1", member_id: null, starts_at: parisToDate(`${new Date().getFullYear()}-12-24`, "00:00").toISOString(), ends_at: parisToDate(`${new Date().getFullYear()}-12-27`, "00:00").toISOString(), reason: "Noël" },
    { id: "a2", member_id: "m2", starts_at: parisToDate(addDays(parisDay(new Date()), 10), "00:00").toISOString(), ends_at: parisToDate(addDays(parisDay(new Date()), 11), "00:00").toISOString(), reason: "Formation" },
  ];
  let heures = [...HEURES];
  const perso: Record<string, Ligne[]> = {};
  const visibles = () => ctx.gerant ? rdv : rdv.filter((r) => r.member_id === ctx.moi.id);
  return {
    async rdvEntre(debut, fin) {
      await attendre();
      const a = parisToDate(debut, "00:00").getTime(), b = parisToDate(addDays(fin, 1), "00:00").getTime();
      return visibles().filter((r) => { const t = new Date(r.starts_at).getTime(); return t >= a && t < b; }).sort((x, y) => x.starts_at.localeCompare(y.starts_at));
    },
    async creneaux(service, membreId, debut, jours) {
      await attendre();
      const s = ctx.prestations.find((p) => p.id === service);
      if (!s) return [];
      const ids = ctx.gerant ? (membreId ? [membreId] : ctx.membres.map((m) => m.id)) : [ctx.moi.id];
      const out: { starts_at: string; member_id: string }[] = [];
      for (let j = 0; j < jours; j++) {
        const jour = addDays(debut, j);
        for (const mid of ids) {
          for (const h of (perso[mid] ?? heures).filter((x) => x.weekday === weekday(jour))) {
            for (let t = toMin(h.starts); t + s.duration_min <= toMin(h.ends); t += 15) {
              const d = parisToDate(jour, fromMin(t));
              if (d.getTime() < Date.now()) continue;
              const f = d.getTime() + s.duration_min * 60000;
              if (rdv.some((r) => r.member_id === mid && r.status !== "cancelled" && new Date(r.starts_at).getTime() < f && new Date(r.ends_at).getTime() > d.getTime())) continue;
              out.push({ starts_at: d.toISOString(), member_id: mid });
            }
          }
        }
      }
      return out.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
    },
    async ajouterRdv(p) {
      await attendre(400);
      const s = ctx.prestations.find((x) => x.id === p.service)!;
      const libres = await this.creneaux(p.service, ctx.gerant ? p.membre : ctx.moi.id, parisDay(new Date(p.starts_at)), 1);
      const c = libres.find((x) => x.starts_at === new Date(p.starts_at).toISOString());
      if (!c) throw new Error("SLOT_TAKEN");
      rdv.push({
        id: `r${Date.now()}`, member_id: c.member_id, service_id: s.id, customer_id: `n${Date.now()}`, starts_at: c.starts_at,
        ends_at: new Date(new Date(c.starts_at).getTime() + s.duration_min * 60000).toISOString(), service_title: s.title, price_cents: s.price_cents,
        status: "confirmed", source: p.source, notes: "", created_at: new Date().toISOString(),
        customers: { first_name: p.prenom, last_name: p.nom, phone: p.tel || null, email: null },
      });
    },
    async deplacerRdv(id, starts_at, membreId) {
      await attendre(300);
      rdv = rdv.map((r) => r.id === id ? { ...r, member_id: membreId ?? r.member_id, starts_at, ends_at: new Date(new Date(starts_at).getTime() + (new Date(r.ends_at).getTime() - new Date(r.starts_at).getTime())).toISOString() } : r);
    },
    async statutRdv(id, statut) { await attendre(); rdv = rdv.map((r) => r.id === id ? { ...r, status: statut } : r); },
    async historique(client) {
      const l = rdv.filter((r) => r.customer_id === client);
      return { venues: l.filter((r) => r.status === "done").length + 3, absences: l.filter((r) => r.status === "no_show").length };
    },
    async absences() { await attendre(); return ctx.gerant ? absences : absences.filter((a) => !a.member_id || a.member_id === ctx.moi.id); },
    async ajouterAbsence(a) { await attendre(); absences = [...absences, { ...a, id: `a${Date.now()}` }].sort((x, y) => x.starts_at.localeCompare(y.starts_at)); },
    async supprimerAbsence(id) { await attendre(); absences = absences.filter((a) => a.id !== id); },
    async horairesSalon() { return heures; },
    async reglerHorairesSalon(l) { await attendre(); heures = l; },
    async horairesMembre(m) { return perso[m] ?? heures; },
    async reglerHorairesMembre(m, l) { await attendre(); if (l) perso[m] = l; else delete perso[m]; },
    async majSalon() { await attendre(); },
    async ajouterPrestation(p) { await attendre(); return { ...p, id: `s${Date.now()}`, active: true, membres: [] }; },
    async majPrestation() { await attendre(); },
    async retirerPrestation() { await attendre(); },
    async membresPrestation() { await attendre(); },
    async ajouterMembre(prenom, email) { await attendre(); return membre(`m${Date.now()}`, prenom, "staff", "none", 9, email || null); },
    async majMembre() { await attendre(); },
    async retirerMembre() { await attendre(); },
    async inviter() { await attendre(500); return { envoye: true, lien: "" }; },
    async clients(): Promise<Client[]> {
      await attendre();
      return CLIENTS.map((c, i) => {
        const l = rdv.filter((r) => r.customer_id === `c${i}`);
        const passes = l.filter((r) => new Date(r.starts_at).getTime() < Date.now());
        const futurs = l.filter((r) => new Date(r.starts_at).getTime() >= Date.now());
        return {
          id: `c${i}`, first_name: c[0], last_name: c[1], phone: "+33" + c[2].slice(1), email: null, note: i === 0 ? "Dégradé bas, toujours le même." : "",
          visites: passes.filter((r) => r.status === "done").length, absences: passes.filter((r) => r.status === "no_show").length,
          dernier: passes.at(-1)?.starts_at ?? null, prochain: futurs[0]?.starts_at ?? null, created_at: new Date(Date.now() - (i % 4) * 90 * 86400000).toISOString(),
          depense_cents: passes.filter((r) => r.status === "done").reduce((s, r) => s + (r.price_cents ?? 0), 0),
          barbier: ctx.membres.find((m) => m.id === (l[0]?.member_id ?? ""))?.first_name ?? null,
        };
      });
    },
    async majNoteClient() { await attendre(); },
    async rdvClient(id) { return rdv.filter((r) => r.customer_id === id).reverse(); },
    async stats(d, f, m) {
      await attendre();
      const parJour: { jour: string; vues: number; reservations: number }[] = [];
      for (let j = d, i = 0; j <= f && i < 400; j = addDays(j, 1), i++) {
        const v = 8 + ((i * 7 + 3) % 13) * 2;
        parJour.push({ jour: j, vues: m ? Math.round(v / 3) : v, reservations: Math.round(v * (m ? 0.06 : 0.14)) });
      }
      return { vues: parJour.reduce((s, x) => s + x.vues, 0), reservations: parJour.reduce((s, x) => s + x.reservations, 0), parJour };
    },
    notifier() {},
    async envoyerPhoto(f) { await attendre(); return URL.createObjectURL(f); },
  };
}
