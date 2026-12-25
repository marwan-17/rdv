import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { Connexion } from "@/app/connexion/Connexion";
import { tServeur } from "@/lib/i18n/serveur";

export async function generateMetadata(): Promise<Metadata> {
  const { t } = await tServeur();
  return { title: t("Rejoindre l'équipe"), robots: { index: false } };
}
export const dynamic = "force-dynamic";

type Info = { salon: string; slug: string; prenom: string; email: string; gerant: string | null; valide: boolean };

/** Lien d'invitation reçu par e-mail : connexion (Google ou code), puis rattachement au salon. */
export default async function Rejoindre({ params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  const { t } = await tServeur();
  const sb = await supabaseServer();
  const { data: info } = await sb.rpc("invitation_info", { p_token: jeton }) as { data: Info | null };
  const { data: { user } } = await sb.auth.getUser();

  let erreur = "";
  if (info?.valide && user) {
    const { error } = await sb.rpc("accepter_invitation", { p_token: jeton });
    if (!error) redirect("/espace");
    erreur = error.message.includes("ALREADY_MEMBER") ? t("Ce compte fait déjà partie de l'équipe.") : t("Impossible de rejoindre l'équipe avec ce compte.");
  }

  return (
    <main className="partage">
      <aside className="panneau">
        <p className="surtitre">{info?.salon ?? ""}</p>
        <p className="titre-l" style={{ maxWidth: 420 }}>{t("Vos rendez-vous, sur votre téléphone.")}</p>
        <p className="legende" style={{ margin: 0 }}>{t("Sans mot de passe")}</p>
      </aside>
      <section className="etape">
        <div className="colonne">
          {!info || !info.valide ? (
            <>
              <TitreDegressif texte={t("Invitation expirée.")} />
              <p className="secondaire" style={{ margin: 0 }}>{t("Ce lien n'est plus valable (il dure 7 jours et ne sert qu'une fois). Demandez à votre gérant de vous renvoyer l'invitation.")}</p>
              <a className="btn secondaire bloc" href="/connexion">{t("J'ai déjà un compte")}</a>
            </>
          ) : (
            <>
              <span className="surtitre">{t("Invité par {nom}", { nom: info.gerant ?? t("le gérant") })} · {info.salon}</span>
              <TitreDegressif texte={t("Rejoignez {salon}.", { salon: info.salon })} />
              <p className="secondaire" style={{ margin: 0 }}>{t("Connectez-vous pour voir vos rendez-vous. Pas de mot de passe à retenir.")}</p>
              {erreur ? <p className="message erreur">{erreur}</p> : null}
              <Connexion erreurLien={false} suite={`/rejoindre/${jeton}`} emailInitial={info.email} invitation />
              <p className="legende" style={{ margin: 0 }}>{t("Vous ne verrez que votre agenda. Les réglages du salon restent chez {nom}.", { nom: info.gerant ?? t("le gérant") })}</p>

            </>
          )}
        </div>
      </section>
    </main>
  );
}
