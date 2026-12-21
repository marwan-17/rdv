import type { Metadata } from "next";
import { Connexion } from "./Connexion";
import { ExemplesDefilants } from "@/components/salon/ExemplesDefilants";
import { tServeur } from "@/lib/i18n/serveur";
import { dansAppli } from "@/lib/appli-serveur";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await tServeur();
  return { title: t("Connexion"), robots: { index: false } };
}

export default async function PageConnexion({ searchParams }: { searchParams: Promise<{ erreur?: string; supprime?: string }> }) {
  const { erreur, supprime } = await searchParams;
  const { t } = await tServeur();
  const appli = await dansAppli();
  return (
    <main className="partage">
      <aside className="panneau exemples">
        <ExemplesDefilants />
      </aside>
      <section className="etape">
        <div className="colonne">
          {supprime ? <p className="message" role="status" style={{ marginTop: 0 }}>{t("Votre compte a été supprimé.")}</p> : null}
          <Connexion erreurLien={erreur === "lien"} appli={appli} />
        </div>
      </section>
    </main>
  );
}
