import type { Metadata } from "next";
import { Connexion } from "./Connexion";
import { BRAND } from "@/lib/config";

export const metadata: Metadata = { title: "Connexion", robots: { index: false } };

export default async function PageConnexion({ searchParams }: { searchParams: Promise<{ erreur?: string }> }) {
  const { erreur } = await searchParams;
  return (
    <main className="partage">
      <aside className="panneau">
        <p className="surtitre">{BRAND}</p>
        <div className="pile">
          <p className="titre-l" style={{ maxWidth: 420 }}>Votre page de réservation, prête en quelques minutes.</p>
          <p className="secondaire" style={{ margin: 0, maxWidth: 420 }}>Vos clients réservent seuls, sans rien installer. Vous voyez tout sur votre téléphone.</p>
        </div>
        <p className="legende" style={{ margin: 0 }}>Sans engagement · Sans mot de passe</p>
      </aside>
      <section className="etape">
        <div className="colonne">
          <Connexion erreurLien={erreur === "lien"} />
        </div>
      </section>
    </main>
  );
}
