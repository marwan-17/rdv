import type { Metadata } from "next";
import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import { Faq, JsonLd, faqSchema } from "@/components/site/Commun";
import { PiedNoir } from "@/components/site/PiedDePage";
import { ARTICLES, estPublie, CONTACT, INSCRIPTION, MAJ, MAJ_ISO, SITE, type Cellule, type QR } from "@/lib/site/contenu";

export type Miette = { label: string; href?: string };

function filSchema(fil: Miette[], chemin: string) {
  return {
    "@context": "https://schema.org", "@type": "BreadcrumbList",
    itemListElement: [{ label: "Accueil", href: "/" }, ...fil].map((m, i, t) => ({
      "@type": "ListItem", position: i + 1, name: m.label, item: `${SITE}${m.href ?? (i === t.length - 1 ? chemin : "/")}`,
    })),
  };
}

/** Gabarit commun des pages SEO (maquette « Gabarit page SEO ») : fil d'Ariane, H1, réponse en une phrase, blocs, FAQ, bandeau. */
export function Article({
  chemin, fil, surtitre, titre, chapoFort, chapo, auteur = false, maj, couverture, faq, schema = [], mention, bandeau = true, children,
}: {
  chemin: string; fil: Miette[]; surtitre?: string; titre: string; chapoFort?: string; chapo?: ReactNode; auteur?: boolean; maj?: { texte: string; iso: string };
  couverture?: { src: string; alt: string };
  faq?: QR[]; schema?: unknown[]; mention?: ReactNode; bandeau?: boolean | { titre: string; texte: string }; children?: ReactNode;
}) {
  const donnees = [filSchema(fil, chemin), ...(faq?.length ? [faqSchema(faq)] : []), ...schema];
  const b = typeof bandeau === "object" ? bandeau : { titre: "Créez votre page Go RDV", texte: "19,99 € / mois · sans engagement · en ligne ce soir" };
  return (
    <>
      <main className="s-etroit s-article">
        <JsonLd data={donnees} />
        <header className="s-article-tete">
          <nav aria-label="Fil d’Ariane">
            <ol className="s-fil">
              <li><a href="/">Accueil</a></li>
              {fil.map((m) => <li key={m.label}>{m.href ? <a href={m.href}>{m.label}</a> : <span aria-current="page">{m.label}</span>}</li>)}
            </ol>
          </nav>
          {surtitre ? <div className="s-surtitre point">{surtitre}</div> : null}
          <h1 className="s-h1">{titre}</h1>
          {chapoFort || chapo ? <p className="s-chapo">{chapoFort ? <strong>{chapoFort}</strong> : null}{chapoFort && chapo ? " " : null}{chapo}</p> : null}
          {auteur ? (
            <div className="s-auteur"><span className="ini" aria-hidden="true">M</span><span>Par <b>Marwan</b>, fondateur de Go RDV · Mis à jour le <time dateTime={maj?.iso ?? MAJ_ISO}>{maj?.texte ?? MAJ}</time></span></div>
          ) : null}
        </header>
        {couverture ? (
          <figure className="s-couverture">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={couverture.src} alt={couverture.alt} width={1600} height={900} fetchPriority="high" />
          </figure>
        ) : null}
        {children}
        {faq?.length ? (
          <Bloc titre="Questions fréquentes"><Faq faq={faq} className="s-faq-article" /></Bloc>
        ) : null}
        {bandeau ? (
          <div className="s-bandeau ap">
            <div><div className="s-h3">{b.titre}</div><p>{b.texte}</p></div>
            <a href={INSCRIPTION}><span>Créer ma page</span><span className="onde" style={{ left: "50%", top: "50%" }} /></a>
          </div>
        ) : null}
        {mention ? <p className="s-mention">{mention}</p> : null}
      </main>
      <PiedNoir />
    </>
  );
}

export function Bloc({ titre, children, id }: { titre?: string; children: ReactNode; id?: string }) {
  return (
    <section className="s-bloc ap" id={id}>
      {titre ? <h2 className="s-h2">{titre}</h2> : null}
      {children}
    </section>
  );
}

function rendre(c: Cellule) {
  if (typeof c === "string") return c;
  if ("oui" in c) return <span className="oui">{c.oui}</span>;
  return <span className="non">{c.non}</span>;
}

/** Tableau : la 1re colonne est l'intitulé de ligne ; `nous` = index de la colonne Go RDV à mettre en avant. */
export function Tableau({ entetes, lignes, nous }: { entetes: string[]; lignes: Cellule[][]; nous?: number }) {
  return (
    <div className="s-tableau-cadre" role="group" aria-label="Tableau, défile sur le côté si besoin" tabIndex={0}>
      <table className={`s-tableau${entetes.length >= 4 ? " large" : ""}`}>
        <thead><tr>{entetes.map((e, i) => <th key={e + i} scope="col" className={i === nous ? "nous" : undefined}>{e || <span className="sr">Critère</span>}</th>)}</tr></thead>
        <tbody>
          {lignes.map((l, i) => (
            <tr key={i}>
              <th scope="row">{rendre(l[0])}</th>
              {l.slice(1).map((c, j) => <td key={j} className={j + 1 === nous ? "nous" : undefined}>{rendre(c)}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function NoteErreur({ releve }: { releve: string }) {
  return <p className="s-note">{releve} Une erreur ? <a href={`mailto:${CONTACT}`}>{CONTACT}</a>, on corrige sous 48 h.</p>;
}

export function DeuxChoix({ nous, eux, nom }: { nous: string[]; eux: string[]; nom: string }) {
  return (
    <div className="s-deux">
      <div className="sombre"><h3 className="s-h3">Prenez Go RDV si…</h3><ul>{nous.map((x) => <li key={x}>{x}</li>)}</ul></div>
      <div><h3 className="s-h3">Prenez {nom} si…</h3><ul>{eux.map((x) => <li key={x}>{x}</li>)}</ul></div>
    </div>
  );
}

/** Image dans le texte d'un article (illustration 1200 × 750, légende facultative). */
export function Figure({ src, alt, legende }: { src: string; alt: string; legende?: string }) {
  return (
    <figure className="s-figure">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={src} alt={alt} width={1200} height={750} loading="lazy" />
      {legende ? <figcaption>{legende}</figcaption> : null}
    </figure>
  );
}

export function Etapes({ etapes }: { etapes: string[] }) {
  return <ol className="s-liste">{etapes.map((e) => <li key={e}>{e}</li>)}</ol>;
}

export function CartesLiens({ liens }: { liens: { titre: string; texte: string; href: string }[] }) {
  return (
    <div className="s-grille-liens">
      {liens.map((l) => (
        <a key={l.href} href={l.href} className="s-carte-lien">
          <span className="t">{l.titre}<svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
          <span className="d">{l.texte}</span>
          <span className="u">go-rdv.app{l.href}</span>
        </a>
      ))}
    </div>
  );
}

export function articleSchema(titre: string, chemin: string, description: string, options: { image?: string; publie?: string; maj?: string } = {}) {
  return {
    "@context": "https://schema.org", "@type": "Article", headline: titre, description, inLanguage: "fr-FR",
    datePublished: options.publie ?? "2026-12-20", dateModified: options.maj ?? MAJ_ISO, mainEntityOfPage: `${SITE}${chemin}`,
    ...(options.image ? { image: `${SITE}${options.image}` } : {}),
    author: { "@type": "Person", name: "Marwan", jobTitle: "Fondateur de Go RDV" },
    publisher: { "@type": "Organization", name: "Go RDV", url: SITE },
  };
}

/** Métadonnées d'un article du blog : titre, description, adresse canonique et image de partage (couverture). */
export function metaArticle(slug: string, titre: string, description: string): Metadata {
  const a = ARTICLES.find((x) => x.slug === slug)!;
  return {
    title: { absolute: titre }, description, alternates: { canonical: `/blog/${slug}` },
    openGraph: { siteName: "Go RDV", locale: "fr_FR", type: "article", title: titre, description, publishedTime: a.dateIso, images: [{ url: a.image, width: 1600, height: 900, alt: a.alt }] },
  };
}

/** À appeler en haut de chaque page d'article : 404 tant que l'article n'est pas sorti (sortie programmée). */
export function verifierSortie(slug: string) {
  const a = ARTICLES.find((x) => x.slug === slug);
  if (!a || !estPublie(a)) notFound();
}
