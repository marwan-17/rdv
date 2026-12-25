import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { AppareilInterne } from "@/components/MesureVisites";
import { fmtPrice } from "@/lib/time";
import { BoutonOffrir } from "./BoutonOffrir";
import { brouillonsARelancer } from "@/lib/notifications";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { finDePeriode, stripe, type Abonnement } from "@/lib/stripe";

export const metadata: Metadata = { title: "Admin", robots: { index: false } };
export const dynamic = "force-dynamic";

type Ligne = {
  id: string; slug: string; name: string; city: string; trade: string; status: string; created_at: string;
  gerant: string | null; gerant_email: string | null; membres: number; rdv_30j: number; rdv_a_venir: number; clients: number;
  abonnement: string; plan: string | null; etat: string; past_due_since: string | null;
};

const ETAT: Record<string, string> = { ok: "Payé", relance: "Relance", ferme: "Résa fermée", hors_ligne: "Hors ligne" };

/** Tableau de bord admin : tous les salons, leur abonnement, leur activité. */
export default async function Admin() {
  const sb = await supabaseServer();
  if (!(await sb.auth.getUser()).data.user) redirect("/admin/connexion"); // pas connecté : écran de connexion admin
  const { data: estAdmin } = await sb.rpc("is_admin");
  if (!estAdmin) redirect("/admin/connexion?autre=1"); // connecté avec un compte non admin
  const { data } = await sb.rpc("admin_salons");
  const salons = (data ?? []) as Ligne[];
  const aRelancer = await brouillonsARelancer();
  // Résiliations programmées : lues chez Stripe (abonnements en cours seulement).
  const { data: encours } = await supabaseAdmin().from("billing").select("business_id, stripe_subscription_id")
    .in("status", ["active", "trialing", "past_due"]).not("stripe_subscription_id", "is", null);
  const finPrevue = new Map<string, string>();
  await Promise.all((encours ?? []).map(async (e) => {
    try {
      const sub = await stripe<Abonnement>(`subscriptions/${e.stripe_subscription_id}`);
      const fin = finDePeriode(sub);
      if (sub.cancel_at_period_end && fin) finPrevue.set(e.business_id, fin);
    } catch { /* Stripe injoignable : on affiche sans cette info */ }
  }));
  const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" });
  const alerte = (s: Ligne) => s.abonnement === "offert" ? null
    : finPrevue.has(s.id) ? `Résiliation prévue le ${jour(finPrevue.get(s.id)!)}`
    : s.abonnement === "canceled" ? "Résilié"
    : s.abonnement === "unpaid" ? "Impayé (relances épuisées)"
    : s.etat === "relance" ? "Paiement refusé, relances en cours"
    : s.etat === "ferme" ? "Impayé : réservation fermée"
    : s.etat === "hors_ligne" ? "Impayé : page hors ligne" : null;
  const aSurveiller = salons.filter((s) => alerte(s));
  const date = (d: string) => new Date(d).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
  const payants = salons.filter((s) => s.abonnement === "active");
  const mrr = payants.reduce((t, s) => t + (s.plan === "equipe" ? 2999 : 1999), 0);
  const chiffres: [string, string][] = [
    ["Salons en ligne", String(salons.filter((s) => s.status === "published").length)],
    ["Abonnés payants", String(payants.length)],
    ["Revenu mensuel", fmtPrice(mrr)],
    ["RDV pris (30 j)", String(salons.reduce((t, s) => t + s.rdv_30j, 0))],
    ["Impayés", String(salons.filter((s) => s.etat !== "ok" && s.abonnement !== "none" && s.abonnement !== "offert").length)],
  ];
  return (
    <main className="espace" style={{ display: "block" }}>
      <AppareilInterne />
      <div className="espace-contenu" style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div className="pile" style={{ gap: 20 }}>
          <div className="rang" style={{ justifyContent: "space-between", alignItems: "flex-end", flexWrap: "wrap", gap: 12 }}>
            <div className="pile serree"><span className="surtitre">Administration</span><TitreDegressif texte="Tableau de bord" /></div>
            <div className="rang" style={{ gap: 8 }}>
              <a className="mini" href="/admin/notifications">Notifications</a>
              <a className="mini" href="/admin/statistiques">Statistiques de visite</a>
            </div>
          </div>
          <div className="grille-admin">
            {chiffres.map(([l, v]) => <div key={l} className="carte"><span className="chiffre titre-l">{v}</span><br /><span className="legende">{l}</span></div>)}
          </div>
          <div id="a-relancer" className="pile serree">
            <h2 className="titre-m">À relancer ({aRelancer.length})</h2>
            <span className="legende">Gérants qui ont créé leur page sans payer. Appelez-les pour les aider à finir.</span>
          </div>
          <div className="carte" style={{ padding: 0, overflowX: "auto" }}>
            <table className="table-clients">
              <thead><tr><th>Salon</th><th>Gérant</th><th>Téléphone</th><th>E-mail</th><th>Créé le</th><th /></tr></thead>
              <tbody>
                {aRelancer.map((b) => (
                  <tr key={b.id} style={{ cursor: "default" }}>
                    <td><strong>{b.nom}</strong></td>
                    <td>{b.gerant || "—"}</td>
                    <td>{b.telephone ? <a href={`tel:${b.telephone.replace(/\s/g, "")}`}>{b.telephone}</a> : "—"}</td>
                    <td>{b.email ? <a href={`mailto:${b.email}`}>{b.email}</a> : "—"}</td>
                    <td>{date(b.cree_le)}</td>
                    <td><a className="mini" href={`/admin/salon/${b.id}`}>Ouvrir son espace</a></td>
                  </tr>
                ))}
                {aRelancer.length === 0 ? <tr><td colSpan={6} className="legende">Personne à relancer pour le moment.</td></tr> : null}
              </tbody>
            </table>
          </div>
          <div id="a-surveiller" className="pile serree">
            <h2 className="titre-m">À surveiller ({aSurveiller.length})</h2>
            <span className="legende">Résiliations programmées, paiements refusés et impayés. Une carte expirée apparaît ici dès que le paiement échoue.</span>
          </div>
          <div className="carte" style={{ padding: 0, overflowX: "auto" }}>
            <table className="table-clients">
              <thead><tr><th>Salon</th><th>Gérant</th><th>Situation</th><th>Offre</th><th /></tr></thead>
              <tbody>
                {aSurveiller.map((s) => (
                  <tr key={s.id} style={{ cursor: "default" }}>
                    <td><strong>{s.name}</strong></td>
                    <td>{s.gerant ?? "—"}<br /><span className="legende">{s.gerant_email ?? ""}</span></td>
                    <td><span className="badge ferme"><span className="point" />{alerte(s)}</span></td>
                    <td>{s.plan === "equipe" ? "Équipe" : s.plan === "salon" ? "Salon" : "—"}</td>
                    <td><a className="mini" href={`/admin/salon/${s.id}`}>Ouvrir son espace</a></td>
                  </tr>
                ))}
                {aSurveiller.length === 0 ? <tr><td colSpan={5} className="legende">Rien à signaler.</td></tr> : null}
              </tbody>
            </table>
          </div>
          <h2 className="titre-m">Tous les salons</h2>
          <div className="carte" style={{ padding: 0, overflowX: "auto" }}>
            <table className="table-clients">
              <thead><tr><th>Salon</th><th>Gérant</th><th>Statut</th><th>Abonnement</th><th>Équipe</th><th>RDV 30 j</th><th>À venir</th><th>Clients</th><th>Créé le</th><th /></tr></thead>
              <tbody>
                {salons.map((s) => (
                  <tr key={s.id} style={{ cursor: "default" }}>
                    <td><strong>{s.name}</strong><br /><a className="legende" href={`/${s.slug}`} target="_blank" rel="noreferrer">/{s.slug}</a></td>
                    <td>{s.gerant ?? "—"}<br /><span className="legende">{s.gerant_email ?? ""}</span></td>
                    <td>{s.status === "published" ? "En ligne" : s.status === "draft" ? "Brouillon" : "En pause"}</td>
                    <td><span className={`badge ${s.etat === "ok" ? "ouvert" : "ferme"}`}><span className="point" />{s.abonnement === "offert" ? "Offert" : ETAT[s.etat] ?? s.etat}</span>{s.plan ? <span className="legende"> · {s.plan === "equipe" ? "Équipe" : "Salon"}</span> : null}{finPrevue.has(s.id) ? <><br /><span className="legende">Fin prévue le {jour(finPrevue.get(s.id)!)}</span></> : null}</td>
                    <td className="chiffre">{s.membres}</td>
                    <td className="chiffre">{s.rdv_30j}</td>
                    <td className="chiffre">{s.rdv_a_venir}</td>
                    <td className="chiffre">{s.clients}</td>
                    <td>{new Date(s.created_at).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris" })}</td>
                    <td><div className="rang" style={{ gap: 6, flexWrap: "nowrap" }}>
                      <a className="mini" href={`/admin/salon/${s.id}`}>Ouvrir son espace</a>
                      <BoutonOffrir id={s.id} offert={s.abonnement === "offert"} />
                    </div></td>
                  </tr>
                ))}
                {salons.length === 0 ? <tr><td colSpan={10} className="legende">Aucun salon pour le moment.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
