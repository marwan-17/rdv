import type { Metadata } from "next";
import { Article, Bloc } from "@/components/site/Article";
import { SITE, articlesPublies } from "@/lib/site/contenu";

export const revalidate = 3600;

export const metadata: Metadata = {
  title: "Blog : gérer ses rendez-vous en salon",
  description: "Les articles de Go RDV pour les gérants de salon : prix des logiciels de réservation, Planity, avis et fiche Google, rendez-vous non honorés. Des réponses courtes et concrètes.",
  alternates: { canonical: "/blog" },
};

export default function Blog() {
  const ARTICLES = articlesPublies();
  const schema = {
    "@context": "https://schema.org", "@type": "Blog", name: "Le blog Go RDV", url: `${SITE}/blog`, inLanguage: "fr-FR",
    blogPost: ARTICLES.map((a) => ({ "@type": "BlogPosting", headline: a.titre, url: `${SITE}/blog/${a.slug}`, datePublished: a.dateIso, image: `${SITE}${a.image}`, author: { "@type": "Person", name: "Marwan" } })),
  };
  return (
    <Article chemin="/blog" fil={[{ label: "Blog" }]} surtitre="Le blog Go RDV" titre="Gérer ses rendez-vous, simplement."
      chapo="Des réponses courtes aux questions que se posent les gérants de salon : prix, avis Google, rendez-vous non honorés, changement de logiciel." schema={[schema]}>
      <Bloc titre={`Tous les articles (${ARTICLES.length})`}>
        <div className="s-blog">
          {ARTICLES.map((a) => (
            <a key={a.slug} href={`/blog/${a.slug}`} className="s-billet">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className="img" src={a.image} alt="" width={1600} height={900} loading="lazy" />
              <span className="meta"><span className="s-pastille">{a.categorie}</span><time dateTime={a.dateIso}>{a.date}</time><span>· {a.lecture} de lecture</span></span>
              <span className="t">{a.titre}</span>
              <span className="d">{a.extrait}</span>
              <span className="lire">Lire l’article <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
            </a>
          ))}
        </div>
      </Bloc>
    </Article>
  );
}
