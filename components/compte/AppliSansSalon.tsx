import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { SupprimerCompte } from "./SupprimerCompte";
import { tServeur } from "@/lib/i18n/serveur";

/** Appli mobile, compte sans salon publié : l'inscription se termine sur le site (pas dans l'appli). */
export async function AppliSansSalon() {
  const { t } = await tServeur();
  return (
    <main className="partage">
      <section className="etape">
        <div className="colonne pile" style={{ gap: 20 }}>
          <TitreDegressif texte={t("Votre salon n'est pas encore en ligne.")} />
          <p className="secondaire" style={{ margin: 0 }}>{t("Terminez votre inscription sur go-rdv.app depuis votre navigateur, puis revenez dans l'appli pour gérer vos rendez-vous.")}</p>
          <form action="/auth/deconnexion" method="post"><button className="btn secondaire bloc">{t("Se déconnecter")}</button></form>
          <SupprimerCompte gerant="sans-salon" />
        </div>
      </section>
    </main>
  );
}
