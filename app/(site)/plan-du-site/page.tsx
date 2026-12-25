import type { Metadata } from "next";
import { Article, Bloc } from "@/components/site/Article";
import { pagesSite } from "@/lib/site/contenu";

export const revalidate = 3600;

export const metadata: Metadata = { title: "Plan du site", description: "Toutes les pages de go-rdv.app.", alternates: { canonical: "/plan-du-site" } };

const GROUPES = ["Go RDV", "Comparer", "Métiers", "Villes", "Blog", "Légal"] as const;

export default function PlanDuSite() {
  return (
    <Article chemin="/plan-du-site" fil={[{ label: "Plan du site" }]} titre="Plan du site." bandeau={false}
      chapo={<>Toutes les pages de go-rdv.app. La version pour les robots est sur <a href="/sitemap.xml">/sitemap.xml</a>.</>}>
      <Bloc>
        <div className="s-plan">
          {GROUPES.map((g) => (
            <div key={g}>
              <h2 className="s-h3">{g}</h2>
              <ul>{pagesSite().filter((p) => p.groupe === g).map((p) => <li key={p.chemin}><a href={p.chemin}>{p.titre}</a></li>)}</ul>
            </div>
          ))}
        </div>
      </Bloc>
    </Article>
  );
}
