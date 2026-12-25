"use client";
import { useEffect, useRef, type ReactNode } from "react";
import { t } from "@/lib/i18n";

/**
 * Fenêtre (modale centrée) ou tiroir (glisse depuis la droite sur ordinateur).
 * Sur téléphone, les deux montent depuis le bas. Échap ou clic dehors pour fermer.
 */
export function Fenetre({ ouverte, onFermer, titre, tiroir = false, children }: {
  ouverte: boolean; onFermer: () => void; titre: string; tiroir?: boolean; children: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ouverte) return;
    const avant = document.activeElement as HTMLElement | null;
    ref.current?.focus();
    const echap = (e: KeyboardEvent) => { if (e.key === "Escape") onFermer(); };
    document.addEventListener("keydown", echap);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => { document.removeEventListener("keydown", echap); document.body.style.overflow = overflow; avant?.focus(); };
  }, [ouverte, onFermer]);
  if (!ouverte) return null;
  return (
    <div className={`voile${tiroir ? " tiroir" : ""}`} onMouseDown={(e) => { if (e.target === e.currentTarget) onFermer(); }}>
      <div className="fenetre" role="dialog" aria-modal="true" aria-label={titre} tabIndex={-1} ref={ref}>
        <div className="rang" style={{ justifyContent: "space-between", flexWrap: "nowrap" }}>
          <h2 className="titre-m">{titre}</h2>
          <button type="button" className="retour" onClick={onFermer} aria-label={t("Fermer")}>
            <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
