import type { ElementType } from "react";

/**
 * Titre à graisse dégressive : chaque lettre perd un peu de graisse, de 800 à 300.
 * `anime` : la graisse ondule (titre d'accueil seulement). Un « \n » dans le texte force un retour à la ligne.
 */
export function TitreDegressif({
  texte, as: Tag = "h1", className = "titre-l", anime = false, de = 800, a = 300,
}: { texte: string; as?: ElementType; className?: string; anime?: boolean; de?: number; a?: number }) {
  const lettres = [...texte].filter((c) => c !== " " && c !== "\n").length;
  const pas = lettres > 1 ? (de - a) / (lettres - 1) : 0;
  let i = 0;
  const mots = texte.replace(/\n/g, " \n").split(" "); // « \nmot » : retour à la ligne avant ce mot
  return (
    <Tag className={`${className} degressif${anime ? " anime" : ""}`} aria-label={texte.replace(/\n/g, " ")}>
      {mots.map((mot, mi) => (
        <span key={mi} aria-hidden="true">
          {mot.startsWith("\n") ? <br /> : null}
          <span className="mot">
            {[...mot.replace("\n", "")].map((c, ci) => {
              const n = i++;
              return (
                <span key={ci} className="l" style={{ fontWeight: Math.round(de - pas * n), animationDelay: anime ? `${(n * 0.06).toFixed(2)}s` : undefined }}>
                  {c}
                </span>
              );
            })}
          </span>
          {mi < mots.length - 1 ? " " : null}
        </span>
      ))}
    </Tag>
  );
}
