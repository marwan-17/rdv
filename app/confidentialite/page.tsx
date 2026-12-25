import type { Metadata } from "next";
import { PageLegale } from "@/components/legal/PageLegale";
import { BRAND } from "@/lib/config";
import { EDITEUR } from "@/lib/legal";

export const metadata: Metadata = { title: "Politique de confidentialité" };

export default function Confidentialite() {
  return (
    <PageLegale titre="Politique de confidentialité">
      <p>
        {BRAND} sert à deux publics : les professionnels qui ont un compte (« gérants » et membres de leur équipe) et leurs
        clients qui réservent un rendez-vous sur la page d&apos;un salon. Cette page explique quelles données sont utilisées,
        pourquoi, combien de temps et quels sont vos droits.
      </p>

      <section>
        <h2>1. Qui est responsable ?</h2>
        <ul>
          <li>
            <strong>Comptes des professionnels</strong> : {EDITEUR.nom}, éditeur de {BRAND} ({EDITEUR.adresse}), est
            responsable du traitement.
          </li>
          <li>
            <strong>Clients qui réservent</strong> : le salon chez qui vous prenez rendez-vous est responsable du traitement.
            {" "}{BRAND} agit pour son compte, comme sous-traitant. Pour exercer vos droits, adressez-vous au salon ; vous pouvez
            aussi nous écrire et nous lui transmettrons votre demande.
          </li>
        </ul>
        <p>Contact : <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>.</p>
      </section>

      <section>
        <h2>2. Données utilisées et finalités</h2>
        <h3>Professionnels</h3>
        <ul>
          <li>Compte : e-mail, prénom, et votre nom et photo si vous vous connectez avec Google. Pour vous connecter et vous écrire au sujet du service.</li>
          <li>Salon : nom, adresse, téléphone, horaires, prestations, prix, photos, membres de l&apos;équipe. Pour afficher votre page publique.</li>
          <li>Abonnement : offre, état des paiements, factures. La carte bancaire est saisie chez Stripe : nous n&apos;y avons jamais accès.</li>
        </ul>
        <p>Base légale : l&apos;exécution du contrat d&apos;abonnement, et nos obligations comptables pour les factures.</p>
        <h3>Personnes qui nous écrivent</h3>
        <ul>
          <li>Prénom, téléphone, e-mail et question, envoyés par le formulaire de la page d&apos;accueil. Seulement pour vous répondre ; votre demande nous arrive par e-mail.</li>
          <li>Une empreinte de votre adresse IP, qui change chaque jour, pour bloquer les robots.</li>
        </ul>
        <p>Base légale : votre demande.</p>
        <h3>Clients qui réservent</h3>
        <ul>
          <li>Prénom, nom, téléphone, e-mail (facultatif), rendez-vous pris, et une note éventuelle de l&apos;équipe du salon.</li>
          <li>
            Pour enregistrer le rendez-vous, vous envoyer la confirmation, le rappel de la veille et le lien pour modifier ou
            annuler, et permettre au salon de tenir son fichier clients. Un code reçu par e-mail peut être demandé à la
            première réservation pour bloquer les fausses réservations.
          </li>
        </ul>
        <p>Base légale : la prise de rendez-vous que vous demandez, et l&apos;intérêt légitime du salon à gérer sa clientèle.</p>
      </section>

      <section>
        <h2>3. Combien de temps ?</h2>
        <ul>
          <li>Tant que le compte du salon est actif. Après la résiliation ou un défaut de paiement, les données sont supprimées au bout de 6 mois.</li>
          <li>Une fiche client est supprimée sur demande du salon ou du client concerné.</li>
          <li>Factures : 10 ans, comme l&apos;exige la loi.</li>
          <li>Les codes de vérification à usage unique expirent au bout de 15 minutes.</li>
        </ul>
      </section>

      <section>
        <h2>4. Qui y a accès ?</h2>
        <p>
          Le salon et son équipe (chaque membre voit son agenda ; le gérant voit tout), l&apos;éditeur pour l&apos;assistance (tout
          accès à l&apos;espace d&apos;un salon est journalisé et le gérant en est prévenu), et nos prestataires techniques, qui
          n&apos;utilisent les données que pour nous rendre service :
        </p>
        <ul>
          <li>Supabase (base de données et connexion), données stockées à Paris, France.</li>
          <li>Vercel Inc. (hébergement du site), États-Unis, encadré par les clauses contractuelles types de la Commission européenne.</li>
          <li>Brevo (envoi des e-mails), France.</li>
          <li>Stripe (paiement des abonnements des professionnels), encadré par les clauses contractuelles types.</li>
          <li>Google (uniquement si vous choisissez « Continuer avec Google »).</li>
        </ul>
        <p>Aucune donnée n&apos;est vendue ni utilisée pour de la publicité.</p>
      </section>

      <section>
        <h2>5. Cookies</h2>
        <p>
          Seuls des cookies nécessaires sont utilisés : ceux qui gardent un professionnel connecté à son espace et ceux qui
          retiennent la langue choisie. Pas de cookie publicitaire.
        </p>
        <p>
          Pour savoir quelles pages sont consultées, le site utilise Vercel Web Analytics, une mesure d&apos;audience sans
          cookie : elle compte les pages vues de façon anonyme et agrégée (page, pays, type d&apos;appareil, site d&apos;origine),
          sans suivre une personne d&apos;un site à l&apos;autre ni d&apos;un jour à l&apos;autre.
        </p>
      </section>

      <section>
        <h2>6. Sécurité</h2>
        <p>
          Connexions chiffrées (HTTPS), connexion sans mot de passe (code à usage unique ou Google), accès aux données limité par
          salon au niveau de la base.
        </p>
      </section>

      <section>
        <h2>7. Vos droits</h2>
        <p>
          Vous pouvez accéder à vos données, les corriger, les faire supprimer, en limiter l&apos;usage, vous opposer à leur
          traitement et les récupérer. Écrivez à <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a> (ou au salon pour une
          réservation). Si vous estimez que vos droits ne sont pas respectés, vous pouvez saisir la CNIL (
          <a href="https://www.cnil.fr">cnil.fr</a>).
        </p>
      </section>
    </PageLegale>
  );
}
