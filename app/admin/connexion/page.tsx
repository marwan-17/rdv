import type { Metadata } from "next";
import { Connexion } from "@/app/connexion/Connexion";

export const metadata: Metadata = { title: "Espace admin", robots: { index: false } };

/** Connexion directe à l'admin (code e-mail, sans Google ni création de compte). Les non-admins restent refusés sur /admin. */
export default async function ConnexionAdmin({ searchParams }: { searchParams: Promise<{ erreur?: string; autre?: string }> }) {
  const { erreur, autre } = await searchParams;
  return (
    <main className="partage">
      <section className="etape">
        <div className="colonne">
          {autre ? <p className="message" role="status" style={{ marginTop: 0 }}>Ce compte n&apos;a pas accès à l&apos;admin. Connectez-vous avec votre e-mail d&apos;administrateur.</p> : null}
          <Connexion erreurLien={erreur === "lien"} admin suite="/admin" />
        </div>
      </section>
    </main>
  );
}
