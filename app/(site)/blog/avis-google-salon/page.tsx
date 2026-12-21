import type { Metadata } from "next";
import { Article, Bloc, Etapes, Figure, articleSchema, metaArticle, verifierSortie } from "@/components/site/Article";
import { article } from "@/lib/site/contenu";

const SLUG = "avis-google-salon";
const CHEMIN = `/blog/${SLUG}`;
const A = article(SLUG);
const TITRE = A.titre;
const DESC = "Pour obtenir plus d’avis Google : demandez juste après la prestation, envoyez le lien direct vers votre fiche et répondez à chaque avis. Sans récompense : c’est interdit.";
export const metadata: Metadata = metaArticle(SLUG, "Plus d’avis Google pour son salon : la méthode (et ce qui est interdit)", DESC);
export const revalidate = 3600;

const LIEN = [
  "Ouvrez business.google.com, ou tapez le nom de votre salon dans Google en étant connecté au compte de la fiche.",
  "Cliquez sur « Demander des avis » (parfois « Obtenir plus d’avis »).",
  "Copiez le lien proposé : il ouvre directement la fenêtre pour noter votre salon.",
  "Collez-le là où vos clients le verront : message de fin, QR code au comptoir, page de réservation.",
];

export default function AvisGoogle() {
  verifierSortie("avis-google-salon");
  const howto = { "@context": "https://schema.org", "@type": "HowTo", name: "Obtenir le lien direct pour recevoir des avis Google", step: LIEN.map((e, i) => ({ "@type": "HowToStep", position: i + 1, text: e })) };
  return (
    <Article chemin={CHEMIN} fil={[{ label: "Blog", href: "/blog" }, { label: "Avis Google" }]} titre={TITRE} auteur couverture={{ src: A.image, alt: A.alt }}
      chapoFort="Pour obtenir plus d’avis Google, demandez-les juste après la prestation, avec le lien direct vers votre fiche, et répondez à chaque avis."
      chapo="C’est simple, gratuit, et ça compte : les avis pèsent dans le classement local de Google et dans le choix des clients. Voici la méthode, et les pièges à éviter."
      faq={[
        { q: "Peut-on offrir une réduction en échange d’un avis Google ?", r: "Non. Le règlement de Google interdit les avis payés, directement ou en nature, et en France les faux avis sont une pratique commerciale trompeuse, punie jusqu’à 2 ans de prison et 300 000 € d’amende." },
        { q: "Peut-on demander des avis seulement aux clients contents ?", r: "Non. Google interdit de solliciter les avis positifs de façon sélective, et de décourager les avis négatifs. Demandez à tous vos clients, de la même façon." },
        { q: "Comment trouver le lien pour laisser un avis sur ma fiche Google ?", r: "Dans votre fiche Google (business.google.com), cliquez sur « Demander des avis » et copiez le lien. Il ouvre directement la fenêtre de notation." },
        { q: "Faut-il répondre aux avis négatifs ?", r: "Oui, calmement et sans se justifier longuement : remerciez, reconnaissez le problème s’il y en a un, proposez d’en parler. Les futurs clients lisent surtout la réponse." },
      ]}
      schema={[howto, articleSchema(TITRE, CHEMIN, DESC, { image: A.image, publie: A.dateIso })]}
      mention="Règles vérifiées le 21 décembre 2026 sur le règlement des contributions de Google et la fiche pratique de la DGCCRF sur les faux avis.">
      <Bloc titre="En bref">
        <ul className="s-liste">
          <li>Le meilleur moment pour demander : <b>juste après la prestation</b>, quand le client se regarde dans le miroir.</li>
          <li>Donnez le <b>lien direct</b> : chaque clic en moins, c’est plus d’avis.</li>
          <li><b>Pas de récompense</b> et pas de tri des clients : c’est interdit par Google et sanctionné en France.</li>
        </ul>
      </Bloc>

      <Bloc titre="1. Demandez au bon moment">
        <p>Un client donne son avis quand il est content <i>et</i> qu’il a son téléphone en main. Le bon moment, c’est donc juste après la coupe, ou dans l’heure qui suit, par un message. Le lendemain, il est déjà passé à autre chose.</p>
        <p>À l’oral, une phrase suffit : « Si ça vous a plu, un petit avis sur Google nous aide beaucoup. » Pas besoin d’en faire plus.</p>
      </Bloc>

      <Bloc titre="2. Donnez le lien direct">
        <p>Demander « allez sur Google et cherchez-nous », c’est perdre la moitié des clients en route. Google vous donne un lien qui ouvre directement la fenêtre de notation de votre salon.</p>
        <Etapes etapes={LIEN} />
        <Figure src="/images/blog/avis-google-parcours.jpg" alt="Le parcours d’un avis : prestation terminée, message avec le lien direct, fenêtre de notation Google, réponse du salon" legende="Moins il y a d’étapes entre la coupe et la fenêtre de notation, plus vous recevez d’avis." />
      </Bloc>

      <Bloc titre="3. Mettez le lien partout où le client passe">
        <ul className="s-liste">
          <li><b>Un QR code au comptoir</b> ou près du miroir, avec « Notez-nous sur Google ».</li>
          <li><b>Le message de fin de rendez-vous</b>, si votre logiciel en envoie un.</li>
          <li><b>Votre réponse WhatsApp</b> quand un client vous remercie.</li>
          <li><b>La page de confirmation</b> de votre réservation en ligne.</li>
        </ul>
      </Bloc>

      <Bloc titre="4. Répondez à chaque avis">
        <p>Un merci court sous chaque avis positif, avec le prénom si possible. Pour un avis négatif : remerciez, reconnaissez le problème s’il est réel, proposez d’en parler en privé, sans entrer dans un débat. Les futurs clients jugent surtout votre réponse.</p>
      </Bloc>

      <Bloc titre="Ce qui est interdit (et sanctionné)">
        <div className="s-encadre">
          <ul className="s-liste">
            <li><b>Offrir quelque chose en échange d’un avis</b> : réduction, produit, coupe offerte. Google l’interdit : les avis payés, « directement ou en nature », sont supprimés.</li>
            <li><b>Ne demander qu’aux clients contents</b>, ou décourager les avis négatifs. Google l’interdit aussi.</li>
            <li><b>Écrire ses propres avis</b>, en faire écrire par l’équipe ou la famille, ou en acheter. En France, c’est une pratique commerciale trompeuse : jusqu’à <b>2 ans de prison et 300 000 € d’amende</b>, selon la DGCCRF.</li>
          </ul>
        </div>
        <p>Le risque ne vaut pas le coup : Google peut supprimer les avis, afficher un avertissement sur votre fiche, voire la suspendre.</p>
      </Bloc>

      <Bloc titre="Avec Go RDV">
        <p>Collez le lien de vos avis Google dans vos réglages : à la fin de chaque réservation, votre client voit cinq étoiles qui l’emmènent directement noter votre salon sur Google. Toutes les étoiles mènent au même endroit, pour tous les clients : c’est conforme aux règles de Google. Compris dans les 19,99 € par mois. <a href="/tarifs">Voir les tarifs</a>.</p>
      </Bloc>
    </Article>
  );
}
