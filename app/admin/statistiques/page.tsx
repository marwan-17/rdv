import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { AppareilInterne } from "@/components/MesureVisites";
import { jetonPresent, statistiques, type Ligne, type Statistiques, type Vue } from "@/lib/statistiques";

export const metadata: Metadata = { title: "Statistiques", robots: { index: false } };
export const dynamic = "force-dynamic";

const PERIODES = [7, 30, 90];
const APPAREILS: Record<string, string> = { desktop: "Ordinateur", mobile: "Téléphone", tablet: "Tablette" };

function Tableau({ colonne, lignes, nom = (c) => c }: { colonne: string; lignes: Ligne[]; nom?: (c: string) => string }) {
  const max = Math.max(1, ...lignes.map((l) => l.vues));
  return (
    <div className="carte" style={{ padding: 0, overflowX: "auto" }}>
      <table className="table-clients">
        <thead><tr><th>{colonne}</th><th>Visiteurs</th><th>Pages vues</th></tr></thead>
        <tbody>
          {lignes.map((l) => (
            <tr key={l.cle} style={{ cursor: "default" }}>
              <td>
                <div>{nom(l.cle)}</div>
                <div style={{ height: 4, borderRadius: 2, marginTop: 4, width: `${(l.vues / max) * 100}%`, background: "var(--rose, #E8457C)" }} />
              </td>
              <td className="chiffre">{l.visiteurs}</td>
              <td className="chiffre">{l.vues}</td>
            </tr>
          ))}
          {lignes.length === 0 ? <tr><td colSpan={3} className="legende">Pas encore de données.</td></tr> : null}
        </tbody>
      </table>
    </div>
  );
}

/** Statistiques de visite du site (Vercel Web Analytics), réservées aux admins. */
export default async function Statistiques({ searchParams }: { searchParams: Promise<{ p?: string; vue?: string }> }) {
  const sb = await supabaseServer();
  if (!(await sb.auth.getUser()).data.user) redirect("/admin/connexion"); // pas connecté : écran de connexion admin
  const { data: estAdmin } = await sb.rpc("is_admin");
  if (!estAdmin) redirect("/admin/connexion?autre=1"); // connecté avec un compte non admin
  const params = await searchParams;
  const p = Number(params.p);
  const vue: Vue = params.vue === "tout" ? "tout" : "prospects";
  const lien = (n: number, v: Vue) => `/admin/statistiques?p=${n}${v === "tout" ? "&vue=tout" : ""}`;
  const actif = { background: "var(--noir, #111)", color: "#fff" };
  const jours = PERIODES.includes(p) ? p : 30;

  let stats: Statistiques | null = null;
  let erreur: string | null = null;
  if (!jetonPresent()) erreur = "Il manque la variable VERCEL_ANALYTICS_TOKEN dans Vercel : les chiffres s'afficheront dès qu'elle sera ajoutée.";
  else {
    try { stats = await statistiques(jours, vue); }
    catch (e) { erreur = `Vercel n'a pas répondu (${e instanceof Error ? e.message : "erreur inconnue"}).`; }
  }
  const jour = (d: string) => new Date(d).toLocaleDateString("fr-FR", { timeZone: "Europe/Paris", day: "2-digit", month: "2-digit" });
  const maxJour = Math.max(1, ...(stats?.parJour ?? []).map((l) => l.vues));

  return (
    <main className="espace" style={{ display: "block" }}>
      <AppareilInterne />
      <div className="espace-contenu" style={{ maxWidth: 1200, margin: "0 auto" }}>
        <div className="pile" style={{ gap: 20 }}>
          <a className="legende" href="/admin">← Tableau de bord</a>
          <div className="pile serree"><span className="surtitre">Administration</span><TitreDegressif texte="Statistiques" /></div>
          <div className="pile serree">
            <div className="rang" style={{ gap: 8 }}>
              {([["prospects", "Prospects"], ["tout", "Toutes les visites"]] as [Vue, string][]).map(([v, nom]) => (
                <a key={v} className="mini" href={lien(jours, v)} aria-current={v === vue ? "page" : undefined} style={v === vue ? actif : undefined}>{nom}</a>
              ))}
            </div>
            <span className="legende">{vue === "prospects"
              ? "Visites depuis la France, sans l'espace gérant, l'admin, la connexion, les pages de test ni les pages des salons."
              : "Tout ce qui a été ouvert sur le site, robots et pays étrangers compris."} Les appareils qui ont ouvert cet admin ne sont plus comptés.</span>
          </div>
          <div className="rang" style={{ gap: 8 }}>
            {PERIODES.map((n) => (
              <a key={n} className="mini" href={lien(n, vue)} aria-current={n === jours ? "page" : undefined}
                style={n === jours ? actif : undefined}>{n} jours</a>
            ))}
          </div>
          {erreur ? <div className="carte legende">{erreur}</div> : null}
          {stats ? (
            <>
              <div className="grille-admin">
                <div className="carte"><span className="chiffre titre-l">{stats.visiteurs}</span><br /><span className="legende">Visiteurs</span></div>
                <div className="carte"><span className="chiffre titre-l">{stats.vues}</span><br /><span className="legende">Pages vues</span></div>
                <div className="carte"><span className="chiffre titre-l">{stats.visiteurs ? (stats.vues / stats.visiteurs).toFixed(1).replace(".", ",") : "0"}</span><br /><span className="legende">Pages par visiteur</span></div>
              </div>
              <div className="carte pile serree">
                <h2 className="titre-m">Pages vues par jour</h2>
                <div style={{ display: "flex", alignItems: "flex-end", gap: 2, height: 140, marginTop: 8 }}>
                  {stats.parJour.map((l) => (
                    <div key={l.cle} title={`${jour(l.cle)} : ${l.vues} pages vues, ${l.visiteurs} visiteurs`}
                      style={{ flex: 1, minWidth: 2, height: `${Math.max(2, (l.vues / maxJour) * 100)}%`, background: "var(--rose, #E8457C)", borderRadius: "2px 2px 0 0" }} />
                  ))}
                  {stats.parJour.length === 0 ? <span className="legende">Pas encore de données.</span> : null}
                </div>
              </div>
              <h2 className="titre-m">Pages les plus vues</h2>
              <Tableau colonne="Page" lignes={stats.pages} />
              <div className="grille-admin" style={{ gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", alignItems: "start" }}>
                <div className="pile serree"><h2 className="titre-m">Sources</h2><Tableau colonne="Site d'origine" lignes={stats.sources} /></div>
                <div className="pile serree"><h2 className="titre-m">Appareils</h2><Tableau colonne="Appareil" lignes={stats.appareils} nom={(c) => APPAREILS[c.toLowerCase()] ?? c} /></div>
                <div className="pile serree"><h2 className="titre-m">Pays</h2><Tableau colonne="Pays" lignes={stats.pays} /></div>
              </div>
              <span className="legende">Chiffres de Vercel Web Analytics, mis à jour toutes les 5 minutes. Le suivi a démarré le 21/12/2026.</span>
            </>
          ) : null}
        </div>
      </div>
    </main>
  );
}
