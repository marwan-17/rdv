import type { Metadata } from "next";
import { Connexion } from "./Connexion";
import { BRAND } from "@/lib/config";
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
      <aside className="panneau">
        <p className="surtitre">{BRAND}</p>
        <div className="pile">
          <p className="titre-l" style={{ maxWidth: 420 }}>{t("Votre page de réservation, prête en quelques minutes.")}</p>
          <p className="secondaire" style={{ margin: 0, maxWidth: 420 }}>{t("Vos clients réservent seuls, sans rien installer. Vous voyez tout sur votre téléphone.")}</p>
        </div>
        <p className="legende" style={{ margin: 0 }}>{t("Sans engagement · Sans mot de passe")}</p>
      </aside>
      <section className="etape">
        <div className="colonne">
          <Connexion erreurLien={erreur === "lien"} />
        </div>
      </section>
    </main>
  );
}
