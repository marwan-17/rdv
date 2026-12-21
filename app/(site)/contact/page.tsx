import type { Metadata } from "next";
import { Article, Bloc } from "@/components/site/Article";
import { CONTACT } from "@/lib/site/contenu";

export const metadata: Metadata = {
  title: "Contact",
  description: `Une question sur Go RDV ? Écrivez à ${CONTACT} : une vraie personne vous répond dans la journée.`,
  alternates: { canonical: "/contact" },
};

export default function Contact() {
  return (
    <Article chemin="/contact" fil={[{ label: "Contact" }]} titre="Une question ? On vous répond."
      chapo={<>Écrivez à <a href={`mailto:${CONTACT}`}><strong>{CONTACT}</strong></a> : une vraie personne vous répond dans la journée, du lundi au samedi.</>}
      schema={[{ "@context": "https://schema.org", "@type": "ContactPage", mainEntity: { "@type": "Organization", name: "Go RDV", email: CONTACT } }]}>
      <Bloc titre="Les questions qu’on nous pose le plus">
        <p>Prix, résiliation, rappels, équipe : la réponse est peut-être déjà dans la FAQ de l’accueil.</p>
        <a className="s-lien-simple" href="/#questions">Voir les questions fréquentes</a>
      </Bloc>
      <Bloc titre="Éditeur"><p>Go RDV, entrepreneur individuel. SIRET et adresse dans les <a href="/mentions-legales">mentions légales</a>.</p></Bloc>
    </Article>
  );
}
