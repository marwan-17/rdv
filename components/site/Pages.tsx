import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Article, Bloc, DeuxChoix, Etapes, NoteErreur, Tableau, articleSchema } from "@/components/site/Article";
import { COMPARAISONS, METIERS_SITE, SITE, VILLES, prestationsMetier } from "@/lib/site/contenu";

/* ---------------------------------------------------------------- Alternatives */

export function metaComparaison(slug: string): Metadata {
  const c = COMPARAISONS.find((x) => x.slug === slug)!;
  return { title: { absolute: c.title }, description: c.description, alternates: { canonical: `/${slug}` }, openGraph: { title: c.title, description: c.description, url: `/${slug}`, type: "article" } };
}

export function PageComparaison({ slug }: { slug: string }) {
  const c = COMPARAISONS.find((x) => x.slug === slug);
  if (!c) notFound();
  return (
    <Article
      chemin={`/${c.slug}`} fil={[{ label: "Comparer", href: "/comparer" }, { label: `Alternative à ${c.nom}` }]}
      titre={c.h1} chapoFort={c.chapoFort} chapo={c.chapo} auteur faq={c.faq}
      schema={[articleSchema(c.h1, `/${c.slug}`, c.description)]}
      mention={`${c.nom} est une marque de son propriétaire. Go RDV n’est pas affilié à ${c.nom}. Comparaison établie à partir des informations publiques disponibles à la date indiquée.`}
    >
      <Bloc titre={`Go RDV ou ${c.nom} : le tableau`}>
        <Tableau entetes={["Critère", "Go RDV", c.nom]} lignes={c.lignes} nous={1} />
        <NoteErreur releve={c.noteReleve} />
      </Bloc>
      <Bloc titre="Lequel choisir ?"><DeuxChoix nous={c.nous} eux={c.eux} nom={c.nom} /></Bloc>
      <Bloc titre="Combien coûte Go RDV ?">
        <p>19,99 € par mois de 1 à 3 personnes, 29,99 € par mois dès la 4e. Rendez-vous illimités, rappels par e-mail, un agenda et un lien par membre. Sans engagement, résiliable en ligne. TVA non applicable, art. 293 B du CGI.</p>
        <a className="s-lien-simple" href="/tarifs">Voir les tarifs détaillés</a>
      </Bloc>
      <Bloc titre={`Passer de ${c.nom} à Go RDV en 3 étapes`}><Etapes etapes={c.migration} /></Bloc>
    </Article>
  );
}

/* ---------------------------------------------------------------- Métiers */

export function metaMetier(slug: string): Metadata {
  const m = METIERS_SITE.find((x) => x.slug === slug)!;
  const description = `Go RDV est un logiciel de prise de rendez-vous en ligne pour ${m.qui}, à 19,99 € par mois sans engagement. Prestations pré-remplies, vos clients réservent sans compte.`;
  return { title: { absolute: m.title }, description, alternates: { canonical: `/${slug}` }, openGraph: { title: m.title, description, url: `/${slug}` } };
}

export function PageMetier({ slug }: { slug: string }) {
  const m = METIERS_SITE.find((x) => x.slug === slug);
  if (!m) notFound();
  const prestations = prestationsMetier(m.cle);
  const faq = [
    { q: `Go RDV convient-il à ${m.unSeul} ?`, r: "Oui. L’offre Salon couvre de 1 à 3 personnes pour 19,99 € par mois." },
    { q: "Mes clients doivent-ils installer une appli ?", r: "Non, ils réservent sur votre page, sans compte ni mot de passe." },
    { q: "Puis-je changer les prestations et les prix ?", r: "Oui, à tout moment depuis votre espace : noms, durées et prix. Les créneaux se recalculent tout seuls." },
  ];
  const schema = {
    "@context": "https://schema.org", "@type": "Service", name: m.h1.replace(/\.$/, ""), serviceType: "Logiciel de prise de rendez-vous en ligne",
    provider: { "@type": "Organization", name: "Go RDV", url: SITE }, areaServed: "FR", audience: { "@type": "BusinessAudience", name: m.qui },
    offers: { "@type": "Offer", price: "19.99", priceCurrency: "EUR" },
  };
  return (
    <Article
      chemin={`/${m.slug}`} fil={[{ label: "Métiers" }, { label: m.nom }]} surtitre={m.pour} titre={m.h1}
      chapoFort={`Go RDV est un logiciel de prise de rendez-vous en ligne pour ${m.qui}, à 19,99 € par mois sans engagement.`}
      chapo="Votre page est en ligne en quelques minutes, vos clients réservent sans compte." faq={faq} schema={[schema]}
    >
      <Bloc titre={m.pense.titre}><p>{m.pense.texte}</p></Bloc>
      <Bloc titre="Les prestations déjà prêtes">
        <Tableau entetes={["Prestation", "Durée", "Prix suggéré"]} lignes={prestations.map((p) => [p.titre, p.duree, p.prix])} />
        <p className="s-note">Vous changez les noms, les durées et les prix en un instant.</p>
      </Bloc>
      <Bloc titre="Comment ça marche">
        <Etapes etapes={["Choisissez votre métier : les prestations ci-dessus sont pré-remplies.", "Posez vos horaires et ceux de votre équipe, pauses comprises.", "Partagez votre lien sur Google, Instagram ou en QR au comptoir."]} />
      </Bloc>
      {m.aLire ? <Bloc titre={m.aLire.titre}><p>{m.aLire.texte}</p><a className="s-lien-simple" href={m.aLire.href}>{m.aLire.lien}</a></Bloc> : null}
      <Bloc titre="Partout en France">
        <div className="s-puces" style={{ justifyContent: "flex-start" }}>
          {VILLES.slice(0, 12).map((v) => <a key={v.slug} className="s-puce petit" href={`/logiciel-rendez-vous/${v.slug}`}>{v.nom}</a>)}
          <a className="s-lien-simple" style={{ alignSelf: "center" }} href="/villes">Toutes les villes →</a>
        </div>
      </Bloc>
      <Bloc titre="Combien ça coûte ?">
        <p>19,99 € par mois de 1 à 3 personnes, 29,99 € dès la 4e. Rendez-vous illimités, sans commission, résiliable en ligne.</p>
        <a className="s-lien-simple" href="/tarifs">Voir les tarifs</a>
      </Bloc>
    </Article>
  );
}

/* ---------------------------------------------------------------- Villes (pour les gérants) */

export function metaVille(slug: string): Metadata {
  const v = VILLES.find((x) => x.slug === slug);
  if (!v) return {};
  const title = `Logiciel de rendez-vous ${v.dans} · 19,99 €/mois sans engagement`;
  const description = `Barbiers, coiffeurs, instituts ${v.dans} : votre page de réservation en ligne pour 19,99 € par mois, sans engagement ni commission. Vos clients réservent sans compte.`;
  return { title: { absolute: title }, description, alternates: { canonical: `/logiciel-rendez-vous/${v.slug}` }, openGraph: { title, description, url: `/logiciel-rendez-vous/${v.slug}` } };
}

export function PageVille({ slug }: { slug: string }) {
  const v = VILLES.find((x) => x.slug === slug);
  if (!v) notFound();
  const chemin = `/logiciel-rendez-vous/${v.slug}`;
  const q = v.quartiers;
  const faq = [
    { q: `Quel est le meilleur logiciel de rendez-vous pour un salon ${v.dans} ?`, r: `Ça dépend de ce que vous cherchez. Si vous avez déjà vos clients ${v.dans} et voulez seulement qu’ils réservent seuls, Go RDV est la solution la plus simple à prix affiché : 19,99 € par mois, sans engagement ni commission. Si vous voulez une place de marché, une caisse ou le paiement en ligne, Planity, Booksy, Treatwell ou Fresha en font plus.` },
    { q: `Combien coûte un logiciel de réservation ${v.dans} ?`, r: "Le prix ne dépend pas de la ville : Go RDV coûte 19,99 € par mois de 1 à 3 personnes et 29,99 € dès la 4e. Les autres outils vont de prix sur devis à 59 € HT par mois, plus des commissions pour certains." },
    { q: "Mes clients doivent-ils créer un compte ?", r: "Non. Ils réservent sur votre page avec leur prénom, leur téléphone et leur e-mail, puis reçoivent une confirmation et un rappel la veille." },
    { q: `Comment mes clients ${v.dans} trouvent-ils ma page ?`, r: "Par votre lien : sur votre fiche Google (lien de réservation), en bio Instagram ou en QR code au comptoir. C’est là que vos clients du quartier vous cherchent déjà." },
  ];
  const schema = {
    "@context": "https://schema.org", "@type": "Service", name: `Logiciel de rendez-vous en ligne ${v.dans}`, serviceType: "Logiciel de prise de rendez-vous en ligne",
    provider: { "@type": "Organization", name: "Go RDV", url: SITE }, areaServed: { "@type": "City", name: v.nom, containedInPlace: { "@type": "AdministrativeArea", name: v.region } },
    offers: [{ "@type": "Offer", price: "19.99", priceCurrency: "EUR", name: "Salon" }, { "@type": "Offer", price: "29.99", priceCurrency: "EUR", name: "Équipe" }],
  };
  const autres = VILLES.filter((x) => x.slug !== v.slug);
  return (
    <Article
      chemin={chemin} fil={[{ label: "Villes", href: "/villes" }, { label: v.nom }]} surtitre={`Pour les salons et indépendants ${v.dans}`}
      titre={`Le logiciel de rendez-vous des salons ${v.dans}.`}
      chapoFort={`Go RDV est un logiciel de prise de rendez-vous en ligne pour les barbiers, coiffeurs et instituts ${v.dans}, à 19,99 € par mois sans engagement.`}
      chapo={`Votre page de réservation est en ligne ce soir ; vos clients, de ${q[0]} à ${q[2]}, réservent seuls, sans compte et sans appli.`}
      auteur faq={faq} schema={[schema]}
      bandeau={{ titre: `Vous avez un salon ${v.dans} ?`, texte: "Votre page en ligne ce soir. 19,99 € / mois, sans engagement." }}
    >
      <Bloc titre={`Pourquoi les salons ${v.dans} choisissent Go RDV`}>
        <div className="s-chiffres">
          <div><b>19,99 €</b><span>par mois, prix affiché, le même pour tous</span></div>
          <div><b>0 %</b><span>de commission sur vos rendez-vous</span></div>
          <div><b>2 clics</b><span>pour résilier, en ligne, sans engagement</span></div>
        </div>
        <p>{`Que votre salon soit dans ${q[0]}, ${q[1]} ou ${q[3]}, vos clients vous trouvent déjà sur Google Maps et Instagram. Go RDV leur permet de réserver tout de suite, à toute heure, sans vous appeler pendant une coupe : vous gardez vos clients, sans passer par une place de marché.`}</p>
      </Bloc>
      <Bloc titre="Ce que fait Go RDV">
        <Tableau entetes={["", "Go RDV"]} nous={1} lignes={[
          ["Page de réservation à votre nom", { oui: "Oui, go-rdv.app/votre-salon" }],
          ["Réservation sans compte client", { oui: "Oui" }],
          ["Rappel la veille par e-mail", { oui: "Oui" }],
          ["Un agenda et un lien par membre", { oui: "Oui" }],
          ["Avis Google après la visite", { oui: "Oui, 5 étoiles vers votre fiche" }],
          ["Place de marché, caisse, paiement", { non: "Non, volontairement" }],
        ]} />
      </Bloc>
      <Bloc titre="Pour tous les métiers à rendez-vous">
        <div className="s-puces" style={{ justifyContent: "flex-start" }}>
          {METIERS_SITE.map((m) => <a key={m.slug} className="s-puce petit" href={`/${m.slug}`}>{m.nom}</a>)}
        </div>
      </Bloc>
      <Bloc titre="Comparer avant de choisir">
        <p>Vous utilisez déjà un outil {v.dans} ? Voici, honnêtement, ce qui le distingue de Go RDV : <a href="/alternative-planity">Planity</a>, <a href="/alternative-booksy">Booksy</a>, <a href="/alternative-treatwell">Treatwell</a>, <a href="/alternative-fresha">Fresha</a>, ou <a href="/comparatif/logiciels-reservation-barbier">le comparatif complet</a>.</p>
      </Bloc>
      <Bloc titre="Dans d’autres villes">
        <div className="s-puces" style={{ justifyContent: "flex-start" }}>
          {autres.map((x) => <a key={x.slug} className="s-puce petit" href={`/logiciel-rendez-vous/${x.slug}`}>{x.nom}</a>)}
        </div>
      </Bloc>
    </Article>
  );
}
