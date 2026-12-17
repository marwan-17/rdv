"use client";
import { JOURS, ORDRE_JOURS, type Semaine } from "@/lib/metiers";
import { t } from "@/lib/i18n";
import type { Ligne } from "@/lib/espace/types";

export function lignesDepuisSemaine(s: Semaine): Ligne[] {
  return s.flatMap((plages, weekday) => plages.map((p) => ({ weekday, starts: p.starts, ends: p.ends })));
}

// Heures proposées : toutes les 15 min de 6:00 à 23:45 (un seul toucher, liste native du téléphone).
const HEURES = Array.from({ length: (24 - 6) * 4 }, (_, i) => {
  const m = 6 * 60 + i * 15;
  return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
});

function Heure({ valeur, onChange, label }: { valeur: string; onChange: (v: string) => void; label: string }) {
  const options = HEURES.includes(valeur) ? HEURES : [...HEURES, valeur].sort();
  return (
    <select className="heure" aria-label={label} value={valeur} onChange={(e) => onChange(e.target.value)}>
      {options.map((h) => <option key={h} value={h}>{h}</option>)}
    </select>
  );
}

/**
 * Horaires de la semaine : une carte, une ligne par jour avec son interrupteur.
 * Un jour ouvert montre directement ses heures (listes déroulantes), « + Pause » et, sur le 1er jour ouvert,
 * « Copier sur tous les jours ouverts ».
 */
export function EditeurSemaine({ semaine, onChange, jours = ORDRE_JOURS }: {
  semaine: Semaine; onChange: (s: Semaine) => void; onErreur?: (m: string) => void; jours?: number[];
}) {
  function maj(j: number, plages: Semaine[number]) {
    const s = semaine.map((x) => [...x]);
    s[j] = plages;
    onChange(s);
  }
  const premierOuvert = jours.find((j) => (semaine[j] ?? []).length > 0);
  // Jour ouvert le plus proche (pour reprendre ses heures quand on ouvre un jour).
  const modele = premierOuvert !== undefined ? semaine[premierOuvert] : [{ starts: "09:00", ends: "19:00" }];

  return (
    <div className="semaine semaine-v2">
      {jours.map((j) => {
        const plages = semaine[j] ?? [];
        const ouvert = plages.length > 0;
        return (
          <div key={j} className="semaine-jour" data-ouvert={ouvert ? "true" : "false"}>
            <div className="ligne">
              <span className="nom">{JOURS[j]}</span>
              {!ouvert ? <span className="ferme">{t("Fermé")}</span> : null}
              {ouvert ? (
                <div className="edition">
                  {plages.map((p, i) => (
                    <div key={i} className="plage">
                      <Heure label={`${t("{jour}, ouverture", { jour: JOURS[j] })}${plages.length > 1 ? ` ${i + 1}` : ""}`} valeur={p.starts}
                        onChange={(v) => maj(j, plages.map((x, k) => k === i ? { ...x, starts: v } : x))} />
                      <span className="tiret" aria-hidden="true">–</span>
                      <Heure label={`${t("{jour}, fermeture", { jour: JOURS[j] })}${plages.length > 1 ? ` ${i + 1}` : ""}`} valeur={p.ends}
                        onChange={(v) => maj(j, plages.map((x, k) => k === i ? { ...x, ends: v } : x))} />
                      {i > 0 ? (
                        <button type="button" className="croix" aria-label={t("Retirer la pause du {jour}", { jour: JOURS[j] })}
                          onClick={() => maj(j, [{ starts: plages[0].starts, ends: plages[plages.length - 1].ends }])} title={t("Retirer la pause")}>
                          <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                        </button>
                      ) : null}
                    </div>
                  ))}
                  <div className="actions">
                    {plages.length === 1 ? (
                      <button type="button" onClick={() => {
                        const p = plages[0];
                        const debutPause = p.starts < "12:00" && p.ends > "13:00" ? "12:00" : p.starts;
                        const finPause = debutPause === "12:00" ? (p.ends > "14:00" ? "14:00" : "13:00") : p.ends;
                        if (debutPause === p.starts) return;
                        maj(j, [{ starts: p.starts, ends: debutPause }, { starts: finPause, ends: p.ends }]);
                      }}>{t("+ Pause")}</button>
                    ) : null}
                    {j === premierOuvert && jours.filter((x) => (semaine[x] ?? []).length > 0).length > 1 ? (
                      <button type="button" onClick={() => onChange(semaine.map((x, k) => jours.includes(k) && x.length > 0 ? plages.map((p) => ({ ...p })) : [...x]))}>
                        {t("Copier sur tous les jours ouverts")}
                      </button>
                    ) : null}
                  </div>
                </div>
              ) : null}
              <label className="bascule">
                <input type="checkbox" role="switch" aria-label={t("{jour} ouvert", { jour: JOURS[j] })} checked={ouvert}
                  onChange={(e) => maj(j, e.target.checked ? modele.map((p) => ({ ...p })) : [])} />
                <span className="piste" aria-hidden="true" />
              </label>
            </div>
          </div>
        );
      })}
    </div>
  );
}
