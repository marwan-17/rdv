"use client";
import { t } from "@/lib/i18n";

const etoile = (
  <svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true">
    <path d="M12 3.2l2.6 5.5 6 .7-4.5 4.1 1.2 5.9L12 16.5l-5.3 2.9 1.2-5.9L3.4 9.4l6-.7z" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinejoin="round" />
  </svg>
);

/**
 * Fin de réservation : 5 étoiles qui mènent aux avis Google du salon.
 * Sans lien d'avis : proposition de suivre le salon sur Instagram (s'il en a un).
 */
export function Etoiles({ nom, avis, instagram }: { nom: string; avis: string | null; instagram?: string }) {
  if (!avis && !instagram) return null;
  return (
    <div className="cl-avis">
      <span className="t">{t("Votre avis compte pour {nom}", { nom })}</span>
      {avis ? (
        <>
          <div className="etoiles">
            {[1, 2, 3, 4, 5].map((n) => (
              <a key={n} href={avis} target="_blank" rel="noopener" aria-label={n > 1 ? t("{n} étoiles sur Google", { n }) : t("1 étoile sur Google")}>{etoile}</a>
            ))}
          </div>
          <span className="l">{t("Touchez une étoile pour nous noter sur Google.")}</span>
          <a className="btn secondaire" href={avis} target="_blank" rel="noopener">{t("Laisser un avis Google")}</a>
        </>
      ) : (
        <>
          <span className="l">{t("Suivez le salon pour voir ses dernières réalisations.")}</span>
          <a className="btn secondaire" href={instagram} target="_blank" rel="noopener">{t("Suivre sur Instagram")}</a>
        </>
      )}
    </div>
  );
}
