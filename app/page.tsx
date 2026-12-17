import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { BRAND } from "@/lib/config";

// Page d'accueil provisoire : la vraie page de présentation viendra avant le lancement.
export default function Accueil() {
  return (
    <main className="ecran">
      <div className="colonne" style={{ justifyContent: "center", flex: 1 }}>
        <p className="surtitre">{BRAND} · préproduction</p>
        <TitreDegressif texte="Vos clients réservent seuls." className="titre-xl" anime />
        <p className="texte-l secondaire">Une page de réservation pour votre salon, prête en quelques minutes. Vos clients n&apos;installent rien.</p>
        <div className="pile serree">
          <a className="btn bloc" href="/connexion">Accéder à mon espace</a>
          <a className="btn secondaire bloc" href="/design">Voir le design system</a>
        </div>
      </div>
    </main>
  );
}
