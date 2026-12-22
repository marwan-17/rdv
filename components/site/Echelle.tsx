/**
 * Affiche une illustration de la maquette (largeur fixe) en la réduisant pour tenir dans la place disponible.
 * Sur téléphone, une première réduction est faite en CSS (.s-echelle, site.css), puis lib/site/navigateur.ts ajuste.
 */
export function Echelle({ html, largeur, className, style }: { html: string; largeur: number; className?: string; style?: React.CSSProperties }) {
  return <div data-echelle={largeur} className={`s-echelle ${className ?? ""}`} style={{ ["--l" as string]: `${largeur}px`, width: largeur, maxWidth: "none", ...style }} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: html }} />;
}
