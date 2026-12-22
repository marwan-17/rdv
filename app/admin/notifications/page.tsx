import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { supabaseAdmin } from "@/lib/supabase/admin";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { EnvoiNotif, type SalonNotif } from "./EnvoiNotif";

export const metadata: Metadata = { title: "Notifications", robots: { index: false } };
export const dynamic = "force-dynamic";

type Historique = { created_at: string; details: { titre?: string; texte?: string; qui?: string; salons?: number | string; telephones?: number } };

/** Envoi de notifications personnalisées aux salons (appli iPhone), réservé aux admins. */
export default async function Notifications() {
  const sb = await supabaseServer();
  if (!(await sb.auth.getUser()).data.user) redirect("/admin/connexion"); // pas connecté : écran de connexion admin
  const { data: estAdmin } = await sb.rpc("is_admin");
  if (!estAdmin) redirect("/admin/connexion?autre=1"); // connecté avec un compte non admin
  const admin = supabaseAdmin();
  const [{ data: salons }, { data: membres }, { data: jetons }, { data: hist }] = await Promise.all([
    admin.from("businesses").select("id, name, city, status").order("name"),
    admin.from("members").select("business_id, user_id, role").eq("active", true).not("user_id", "is", null),
    admin.from("push_tokens").select("user_id"),
    admin.from("audit_log").select("created_at, details").eq("action", "admin.push").order("created_at", { ascending: false }).limit(30),
  ]);
  const parCompte = new Map<string, number>();
  for (const j of jetons ?? []) parCompte.set(j.user_id, (parCompte.get(j.user_id) ?? 0) + 1);
  const liste: SalonNotif[] = (salons ?? []).map((s) => {
    const m = (membres ?? []).filter((x) => x.business_id === s.id);
    const tel = (role?: string) => m.filter((x) => !role || x.role === role).reduce((t, x) => t + (parCompte.get(x.user_id!) ?? 0), 0);
    return { id: s.id, nom: s.name, ville: s.city ?? "", enLigne: s.status === "published", telGerant: tel("owner"), telEquipe: tel() };
  });
  const date = (d: string) => new Date(d).toLocaleString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit", year: "2-digit", hour: "2-digit", minute: "2-digit" });

  return (
    <main className="espace" style={{ display: "block" }}>
      <div className="espace-contenu" style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div className="pile" style={{ gap: 20 }}>
          <a className="legende" href="/admin">← Tableau de bord</a>
          <div className="pile serree"><span className="surtitre">Administration</span><TitreDegressif texte="Notifications" /></div>
          <p className="legende" style={{ margin: 0 }}>
            Message envoyé sur l&apos;iPhone des salons qui ont l&apos;appli et ont accepté les notifications ({jetons?.length ?? 0} téléphone{(jetons?.length ?? 0) > 1 ? "s" : ""} au total).
            Ils peuvent couper ces messages dans l&apos;appli (« Conseils et nouveautés »).
          </p>
          <EnvoiNotif salons={liste} />
          <h2 className="titre-s" style={{ margin: "12px 0 0" }}>Historique</h2>
          <div className="carte" style={{ padding: 0, overflowX: "auto" }}>
            <table className="table-clients">
              <thead><tr><th>Date</th><th>Message</th><th>Pour</th><th>Téléphones</th></tr></thead>
              <tbody>
                {((hist ?? []) as Historique[]).map((h, i) => (
                  <tr key={i} style={{ cursor: "default" }}>
                    <td>{date(h.created_at)}</td>
                    <td><strong>{h.details.titre}</strong><br /><span className="legende">{h.details.texte}</span></td>
                    <td>{h.details.salons === "tous" ? "Tous les salons" : `${h.details.salons} salon(s)`} · {h.details.qui === "equipe" ? "toute l'équipe" : "gérants"}</td>
                    <td className="chiffre">{h.details.telephones ?? 0}</td>
                  </tr>
                ))}
                {(hist ?? []).length === 0 ? <tr><td colSpan={4} className="legende">Aucun envoi pour l&apos;instant.</td></tr> : null}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </main>
  );
}
