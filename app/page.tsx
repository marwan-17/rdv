import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { BRAND } from "@/lib/config";
import { LiensLegaux } from "@/components/legal/PageLegale";

// Page d'accueil provisoire : la vraie page de présentation viendra avant le lancement.
export default function Accueil() {
  return (
    <main className="ecran">
      <div className="colonne" style={{ justifyContent: "center", flex: 1 }}>
        <p className="surtitre">{process.env.VERCEL_ENV === "production" ? BRAND : `${BRAND} · version de test`}</p>
        <TitreDegressif texte="Vos clients réservent seuls." className="titre-xl" anime />
        <p className="texte-l secondaire">Votre page de rendez-vous en ligne en 3 minutes. Sans engagement.</p>
        <div className="pile serree">
          <div className="double-pilule">
            <div className="contexte"><span>Mise en place</span><strong>3 min</strong></div>
            <a className="btn bloc" href="/connexion">Créer ma page</a>
          </div>
          <a className="btn lien" href="/connexion">J&apos;ai déjà un compte</a>
        </div>
      </div>
      <LiensLegaux />
    </main>
  );
}
