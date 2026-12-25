import type { Metadata } from "next";
import { PageLegale } from "@/components/legal/PageLegale";
import { BRAND, siteUrl } from "@/lib/config";
import { EDITEUR, HEBERGEUR } from "@/lib/legal";

export const metadata: Metadata = { title: "Mentions légales" };

export default function MentionsLegales() {
  return (
    <PageLegale titre="Mentions légales">
      <section>
        <h2>Éditeur du site</h2>
        <p>
          Le site {siteUrl().replace(/^https?:\/\//, "")} et le service {BRAND} sont édités par :<br />
          {EDITEUR.nom}, {EDITEUR.statut}<br />
          {EDITEUR.adresse}<br />
          {EDITEUR.siret}<br />
          {EDITEUR.tva}<br />
          Contact : <a href={`mailto:${EDITEUR.email}`}>{EDITEUR.email}</a>
        </p>
        <p>Directeur de la publication : {EDITEUR.directeurPublication}.</p>
      </section>

      <section>
        <h2>Hébergement</h2>
        <p>
          Site hébergé par {HEBERGEUR.nom}, {HEBERGEUR.adresse} (<a href={HEBERGEUR.site}>{HEBERGEUR.site.replace("https://", "")}</a>).<br />
          Les données (comptes, rendez-vous, fichiers clients) sont stockées par Supabase dans un centre de données situé à Paris (France).
        </p>
      </section>

      <section>
        <h2>Propriété intellectuelle</h2>
        <p>
          La marque {BRAND}, le site, son code, ses textes et ses visuels appartiennent à l&apos;éditeur. Toute reproduction sans
          autorisation est interdite. Les photos, noms et contenus publiés par les salons sur leur page restent leur propriété.
        </p>
      </section>

      <section>
        <h2>Données personnelles et cookies</h2>
        <p>
          Le traitement des données personnelles est décrit dans la <a href="/confidentialite">politique de confidentialité</a>.
          Le site n&apos;utilise que des cookies nécessaires à son fonctionnement (connexion à l&apos;espace gérant), sans publicité
          ni mesure d&apos;audience : aucun consentement n&apos;est donc demandé.
        </p>
      </section>
    </PageLegale>
  );
}
