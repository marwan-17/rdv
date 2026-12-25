import type { ReactNode } from "react";

/** Signature de la DA : capsule noire qui donne le contexte, avec l'action blanche dedans. */
export function DoublePilule({ gauche, droite, children }: { gauche: ReactNode; droite?: ReactNode; children: ReactNode }) {
  return (
    <div className="double-pilule">
      <div className="contexte"><span>{gauche}</span>{droite ? <strong>{droite}</strong> : null}</div>
      {children}
    </div>
  );
}
