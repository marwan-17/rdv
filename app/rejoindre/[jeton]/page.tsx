import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { supabaseServer } from "@/lib/supabase/server";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { Connexion } from "@/app/connexion/Connexion";

export const metadata: Metadata = { title: "Rejoindre l'équipe", robots: { index: false } };
export const dynamic = "force-dynamic";

type Info = { salon: string; slug: string; prenom: string; email: string; gerant: string | null; valide: boolean };

/** Lien d'invitation reçu par e-mail : connexion (Google ou code), puis rattachement au salon. */
export default async function Rejoindre({ params }: { params: Promise<{ jeton: string }> }) {
  const { jeton } = await params;
  const sb = await supabaseServer();
  const { data: info } = await sb.rpc("invitation_info", { p_token: jeton }) as { data: Info | null };
  const { data: { user } } = await sb.auth.getUser();

  let erreur = "";
  if (info?.valide && user) {
    const { error } = await sb.rpc("accepter_invitation", { p_token: jeton });
    if (!error) redirect("/espace");
    erreur = error.message.includes("ALREADY_MEMBER") ? "Ce compte fait déjà partie de l'équipe." : "Impossible de rejoindre l'équipe avec ce compte.";
  }

  return (
    <main className="partage">
      <aside className="panneau">
        <p className="surtitre">{info?.salon ?? ""}</p>
        <p className="titre-l" style={{ maxWidth: 420 }}>Vos rendez-vous, sur votre téléphone.</p>
        <p className="legende" style={{ margin: 0 }}>Sans mot de passe</p>
      </aside>
      <section className="etape">
        <div className="colonne">
          {!info || !info.valide ? (
            <>
              <TitreDegressif texte="Invitation expirée." />
              <p className="secondaire" style={{ margin: 0 }}>Ce lien n&apos;est plus valable (il dure 7 jours et ne sert qu&apos;une fois). Demandez à votre gérant de vous renvoyer l&apos;invitation.</p>
              <a className="btn secondaire bloc" href="/connexion">J&apos;ai déjà un compte</a>
            </>
          ) : (
            <>
              <span className="surtitre">Invité par {info.gerant ?? "le gérant"} · {info.salon}</span>
              <TitreDegressif texte={`Rejoignez ${info.salon}.`} />
              <p className="secondaire" style={{ margin: 0 }}>Connectez-vous pour voir vos rendez-vous. Pas de mot de passe à retenir.</p>
              {erreur ? <p className="message erreur">{erreur}</p> : null}
              <Connexion erreurLien={false} suite={`/rejoindre/${jeton}`} emailInitial={info.email} invitation />
              <p className="legende" style={{ margin: 0 }}>Vous ne verrez que votre agenda. Les réglages du salon restent chez {info.gerant ?? "le gérant"}.</p>
            </>
          )}
        </div>
      </section>
    </main>
  );
}
