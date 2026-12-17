import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { TitreDegressif } from "@/components/ui/TitreDegressif";

export const metadata: Metadata = { title: "Mon espace", robots: { index: false } };
export const dynamic = "force-dynamic";

type Lien = { id: string; business_id: string; first_name: string; role: "owner" | "staff"; businesses: { name: string; slug: string; city: string; status: string } | null };

// Espace provisoire de la phase 1 : vérifie la connexion et les données visibles selon le rôle.
// L'accueil, l'agenda et les réglages arrivent en phase 4.
export default async function Espace() {
  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  const { data: liens } = await supabase
    .from("members")
    .select("id, business_id, first_name, role, businesses(name, slug, city, status)")
    .eq("user_id", user!.id)
    .returns<Lien[]>();
  // Pas encore de salon, ou salon créé mais pas publié : on (re)part à la mise en place.
  const proprio = (liens ?? []).find((l) => l.role === "owner");
  if ((liens ?? []).length === 0 || proprio?.businesses?.status === "draft") redirect("/mise-en-place");
  const { data: admin } = await supabase.from("admins").select("user_id").maybeSingle();

  const compteurs = await Promise.all((liens ?? []).map(async (l) => {
    const [{ count: rdv }, { count: clients }] = await Promise.all([
      supabase.from("appointments").select("id", { count: "exact", head: true }).eq("business_id", l.business_id).neq("status", "cancelled"),
      supabase.from("customers").select("id", { count: "exact", head: true }).eq("business_id", l.business_id),
    ]);
    return { id: l.id, rdv: rdv ?? 0, clients: clients ?? 0 };
  }));

  const via = user?.app_metadata?.provider === "google" ? "Google" : "code e-mail";

  return (
    <main className="ecran" style={{ background: "var(--brume)" }}>
      <div className="colonne" style={{ maxWidth: 560 }}>
        <p className="surtitre">Mon espace · préproduction</p>
        <TitreDegressif texte="Vous êtes connecté." />
        <div className="carte pile serree">
          <span className="legende">Compte</span>
          <span className="texte" style={{ fontWeight: 500 }}>{user?.email}</span>
          <span className="legende">Connexion via {via}{admin ? " · administrateur" : ""}</span>
        </div>

        {(liens ?? []).length === 0 ? (
          <div className="carte pile serree">
            <span className="titre-s">Aucun établissement pour l&apos;instant</span>
            <span className="secondaire">La création de votre salon arrive avec l&apos;inscription (phase 3).</span>
          </div>
        ) : (
          (liens ?? []).map((l) => {
            const c = compteurs.find((x) => x.id === l.id);
            return (
              <div key={l.id} className="double-pilule">
                <div className="contexte">
                  <span>{l.businesses?.name} · {l.businesses?.city}</span>
                  <strong>{l.role === "owner" ? "Gérant" : "Membre"}</strong>
                </div>
                <div className="carte" style={{ borderRadius: 24, padding: 20 }}>
                  <div className="rang" style={{ justifyContent: "space-between" }}>
                    <span><span className="chiffre titre-m">{c?.rdv ?? 0}</span> <span className="legende">rendez-vous visibles</span></span>
                    <span><span className="chiffre titre-m">{c?.clients ?? 0}</span> <span className="legende">clients visibles</span></span>
                  </div>
                </div>
              </div>
            );
          })
        )}

        <form action="/auth/deconnexion" method="post">
          <button className="btn secondaire bloc">Se déconnecter</button>
        </form>
      </div>
    </main>
  );
}
