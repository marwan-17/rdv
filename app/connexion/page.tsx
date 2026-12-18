import type { Metadata } from "next";
import { Connexion } from "./Connexion";
import { ExemplesDefilants } from "@/components/salon/ExemplesDefilants";
import { tServeur } from "@/lib/i18n/serveur";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await tServeur();
  return { title: t("Connexion"), robots: { index: false } };
}

export default async function PageConnexion({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  const { t } = await tServeur();
  return (
    <main className="partage">
      <aside className="panneau exemples">
        <ExemplesDefilants />
      </aside>
      <section className="etape">
        <div className="colonne">
          <Connexion erreurLien={erreur === "lien"} />
        </div>
      </section>
    </main>
  );
}
