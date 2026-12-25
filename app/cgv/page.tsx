import type { Metadata } from "next";
import { PageLegale } from "@/components/legal/PageLegale";
import { BRAND } from "@/lib/config";
import { EDITEUR, OFFRES } from "@/lib/legal";

export const metadata: Metadata = { title: "Conditions générales de vente" };

export default function Cgv() {
  return (
    <PageLegale titre="Conditions générales de vente et d'utilisation">
      <section>
        <h2>1. Objet</h2>
        <p>
          Les présentes conditions encadrent l&apos;abonnement au service {BRAND}, édité par {EDITEUR.nom} ({EDITEUR.siret}),
          ci-après « l&apos;Éditeur ». {BRAND} permet à un professionnel (« le Client », par exemple un salon de coiffure ou de
          barbier) de publier une page de prise de rendez-vous en ligne, de gérer son agenda, son équipe et son fichier clients.
          Le service est réservé aux professionnels. Souscrire un abonnement vaut acceptation des présentes conditions.
        </p>
      </section>

      <section>
        <h2>2. Offres et prix</h2>
        <ul>
          <li>Offre {OFFRES.salon.nom} : {OFFRES.salon.prix} par mois, {OFFRES.salon.detail}.</li>
          <li>Offre {OFFRES.equipe.nom} : {OFFRES.equipe.prix} par mois, {OFFRES.equipe.detail}.</li>
        </ul>
        <p>
          Prix nets : {EDITEUR.tva}. L&apos;abonnement est payable d&apos;avance, chaque mois, par carte bancaire via notre
          prestataire de paiement Stripe. Il n&apos;y a pas de période d&apos;essai gratuite. Quand le Client ajoute un 4ᵉ membre
          d&apos;équipe, l&apos;abonnement passe automatiquement à l&apos;offre {OFFRES.equipe.nom} ; quand il repasse à 3 membres
          ou moins, il revient à l&apos;offre {OFFRES.salon.nom}. La différence est calculée au prorata des jours restants et le
          Client en est informé par e-mail. L&apos;Éditeur peut faire évoluer ses prix en prévenant le Client par e-mail au moins
          30 jours avant ; le Client peut résilier avant l&apos;entrée en vigueur du nouveau prix.
        </p>
      </section>

      <section>
        <h2>3. Durée et résiliation</h2>
        <p>
          L&apos;abonnement est sans engagement et se renouvelle chaque mois. Le Client peut le résilier à tout moment depuis son
          espace (Réglages › Abonnement) : la résiliation prend effet à la fin du mois déjà payé, sans remboursement du mois en
          cours. Le Client peut exporter son fichier clients avant la fin de l&apos;abonnement.
        </p>
        <p>
          Si le Client remplit les conditions de l&apos;article L221-3 du Code de la consommation (professionnel employant 5
          salariés au plus, contrat hors du champ de son activité principale), il dispose d&apos;un délai de rétractation de 14
          jours à compter de la souscription, en écrivant à <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>. S&apos;il a
          demandé à utiliser le service pendant ce délai, la part correspondant aux jours utilisés reste due.
        </p>
      </section>

      <section>
        <h2>4. Défaut de paiement</h2>
        <p>
          En cas d&apos;échec de paiement, le Client est prévenu par e-mail et le paiement est retenté automatiquement. Sans
          régularisation : 7 jours après l&apos;échec, la réservation en ligne est fermée (la page reste visible et invite à
          téléphoner) ; 30 jours après, la page est mise hors ligne. L&apos;agenda reste accessible au Client pendant ce temps.
          Les données sont conservées 6 mois après l&apos;échec, puis supprimées. Tout se rétablit dès le paiement.
        </p>
      </section>

      <section>
        <h2>5. Obligations du Client</h2>
        <p>
          Le Client garantit l&apos;exactitude des informations publiées sur sa page (adresse, horaires, prestations, prix,
          photos) et détient les droits sur les photos qu&apos;il met en ligne. Il gère les rendez-vous pris par ses propres
          clients et reste seul responsable de la relation avec eux (accueil, prestation, annulations, encaissement). Il
          s&apos;engage à ne pas utiliser le service à des fins illicites ni à envoyer de messages non sollicités.
        </p>
      </section>

      <section>
        <h2>6. Disponibilité et responsabilité</h2>
        <p>
          L&apos;Éditeur fait ses meilleurs efforts pour que le service soit accessible en permanence, sans pouvoir le garantir
          (maintenance, panne d&apos;un prestataire, force majeure). Il est tenu à une obligation de moyens. Sa responsabilité est
          limitée aux dommages directs et, au total, au montant payé par le Client au cours des 12 derniers mois. Il ne répond
          pas des pertes indirectes (manque à gagner, rendez-vous non honorés, perte de clientèle).
        </p>
      </section>

      <section>
        <h2>7. Données personnelles des clients du salon</h2>
        <p>
          Pour les données des clients du salon (nom, téléphone, e-mail, historique de rendez-vous), le Client est responsable
          du traitement et l&apos;Éditeur agit comme sous-traitant au sens de l&apos;article 28 du RGPD. L&apos;Éditeur
          s&apos;engage à : ne traiter ces données que pour fournir le service et sur instruction du Client ; en assurer la
          confidentialité et la sécurité ; ne faire appel qu&apos;aux sous-traitants listés dans la{" "}
          <a href="/confidentialite">politique de confidentialité</a> ; aider le Client à répondre aux demandes des personnes ;
          le prévenir sans délai en cas de violation de données ; supprimer les données à la fin du contrat (voir article 4) ou
          les lui restituer s&apos;il le demande.
        </p>
      </section>

      <section>
        <h2>8. Suspension</h2>
        <p>
          L&apos;Éditeur peut suspendre un compte en cas de manquement grave (contenu illicite, fraude, usage abusif), après
          avoir prévenu le Client par e-mail, sauf urgence.
        </p>
      </section>

      <section>
        <h2>9. Modification des conditions</h2>
        <p>
          L&apos;Éditeur peut modifier ces conditions. Le Client est prévenu par e-mail 30 jours avant toute modification
          importante et peut résilier s&apos;il la refuse.
        </p>
      </section>

      <section>
        <h2>10. Droit applicable et litiges</h2>
        <p>
          Ces conditions sont soumises au droit français. En cas de désaccord, les parties cherchent d&apos;abord une solution
          amiable (écrire à <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>). À défaut, le litige est porté devant les
          tribunaux compétents du ressort du domicile de l&apos;Éditeur.
        </p>
      </section>
    </PageLegale>
  );
}
