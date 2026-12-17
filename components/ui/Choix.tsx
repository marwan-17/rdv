"use client";
import type { ReactNode } from "react";

export function Coche() {
  return (
    <span className="coche" aria-hidden="true">
      <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
    </span>
  );
}

/** Carte de choix blanche, contour et coche noirs quand elle est choisie. */
export function Choix({ choisi, onClick, children, detail }: { choisi: boolean; onClick: () => void; children: ReactNode; detail?: ReactNode }) {
  return (
    <button type="button" className="choix" aria-pressed={choisi} onClick={onClick}>
      <span>{children}{detail ? <span className="detail">{detail}</span> : null}</span>
      <Coche />
    </button>
  );
}

export function Progression({ etape, total }: { etape: number; total: number }) {
  return (
    <div className="progression" role="progressbar" aria-valuemin={1} aria-valuemax={total} aria-valuenow={etape} aria-label={`Étape ${etape} sur ${total}`}>
      {Array.from({ length: total }, (_, i) => <span key={i} className={i < etape ? "fait" : ""} />)}
    </div>
  );
}

/** Créneaux sur 2 lignes qui défilent horizontalement ; la dernière colonne est coupée exprès. */
export function Creneaux({ heures, choisi, pris = [], onChoisir }: { heures: string[]; choisi?: string; pris?: string[]; onChoisir: (h: string) => void }) {
  return (
    <div className="creneaux" role="listbox" aria-label="Créneaux disponibles">
      {heures.map((h) => (
        <button key={h} type="button" className="creneau" role="option" aria-selected={choisi === h} aria-pressed={choisi === h}
          disabled={pris.includes(h)} onClick={() => onChoisir(h)}>
          {h.replace(/^0/, "").replace(":", "h").replace(/h00$/, "h")}
        </button>
      ))}
    </div>
  );
}
