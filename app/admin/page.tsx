import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { fmtPrice } from "@/lib/time";
import { BoutonOffrir } from "./BoutonOffrir";
import { brouillonsARelancer } from "@/lib/notifications";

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
  const { data: estAdmin } = await sb.rpc("is_admin");
  if (!estAdmin) notFound();
  const { data } = await sb.rpc("admin_salons");
  const salons = (data ?? []) as Ligne[];
  const aRelancer = await brouillonsARelancer();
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
      <div className="espace-contenu" style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div className="pile" style={{ gap: 20 }}>
          <div className="pile serree"><span className="surtitre">Administration</span><TitreDegressif texte="Tableau de bord" /></div>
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
                    <td><span className={`badge ${s.etat === "ok" ? "ouvert" : "ferme"}`}><span className="point" />{s.abonnement === "offert" ? "Offert" : ETAT[s.etat] ?? s.etat}</span>{s.plan ? <span className="legende"> · {s.plan === "equipe" ? "Équipe" : "Salon"}</span> : null}</td>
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
