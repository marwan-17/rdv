import type { ReactNode } from "react";
import { INSCRIPTION, type QR } from "@/lib/site/contenu";

export function Fleche({ taille = 16 }: { taille?: number }) {
  return (
    <svg width={taille} height={taille} viewBox="0 0 16 16" aria-hidden="true">
      <path d="M3 8h10M9 4l4 4-4 4" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export function Coche({ taille = 12 }: { taille?: number }) {
  return (
    <span className="s-coche">
      <svg width={taille} height={taille} viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
    </span>
  );
}

/** Bouton rose « Créer ma page » avec la flèche noire ronde (maquette). */
export function BoutonRose({ href = INSCRIPTION, children = "Créer ma page", className = "" }: { href?: string; children?: ReactNode; className?: string }) {
  return (
    <a href={href} className={`s-cta ${className}`}>
      <span style={{ position: "relative", zIndex: 1 }}>{children}</span>
      <span className="fleche"><Fleche /></span>
    </a>
  );
}

/** Capsule noire « Sans engagement | 19,99 € / mois » + bouton blanc avec l'onde rose. */
export function Capsule({ href = INSCRIPTION, libelle = "Créer ma page", rose = false }: { href?: string; libelle?: string; rose?: boolean }) {
  return (
    <div className={`s-capsule${rose ? " rose" : ""}`}>
      {rose ? null : <div className="ligne"><span>Sans engagement</span><strong>19,99 € / mois</strong></div>}
      <a href={href}><span>{libelle}</span>{rose ? null : <span className="onde" style={{ left: "50%", top: "50%" }} />}</a>
    </div>
  );
}

export function Surtitre({ children, point = false, clair = false }: { children: ReactNode; point?: boolean; clair?: boolean }) {
  return <div className={`s-surtitre${point ? " point" : ""}${clair ? " clair" : ""}`}>{children}</div>;
}

/** Données structurées schema.org. */
export function JsonLd({ data }: { data: unknown }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />;
}

export function faqSchema(faq: QR[]) {
  return {
    "@context": "https://schema.org", "@type": "FAQPage",
    mainEntity: faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.r } })),
  };
}

/** Questions en accordéon (details/summary : lisible sans JavaScript et par les robots). */
export function Faq({ faq, ouvertes = 0, className = "" }: { faq: QR[]; ouvertes?: number; className?: string }) {
  return (
    <div className={`s-faq ${className}`}>
      {faq.map((f, i) => (
        <details key={f.q} open={i < ouvertes}>
          <summary><h3>{f.q}</h3><span className="signe" aria-hidden="true" /></summary>
          <p className="reponse">{f.r}</p>
        </details>
      ))}
    </div>
  );
}
