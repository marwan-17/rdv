"use client";
import { useState } from "react";
import { JOURS, ORDRE_JOURS, type Semaine } from "@/lib/metiers";
import type { Ligne } from "@/lib/espace/types";

export function lignesDepuisSemaine(s: Semaine): Ligne[] {
  return s.flatMap((plages, weekday) => plages.map((p) => ({ weekday, starts: p.starts, ends: p.ends })));
}

/**
 * Horaires de la semaine (maquette « Vos horaires d'ouverture ») : une ligne par jour,
 * plages à droite et interrupteur. Toucher un jour ouvert permet de changer les heures ou d'ajouter une pause.
 */
export function EditeurSemaine({ semaine, onChange, onErreur, jours = ORDRE_JOURS }: {
  semaine: Semaine; onChange: (s: Semaine) => void; onErreur: (m: string) => void; jours?: number[];
}) {
  const [edite, setEdite] = useState<number | null>(null);
  function maj(j: number, plages: Semaine[number]) {
    const s = semaine.map((x) => [...x]);
    s[j] = plages;
    onChange(s);
  }
  return (
    <div className="semaine">
      {jours.map((j) => {
        const plages = semaine[j] ?? [];
        const ouvert = plages.length > 0;
        return (
          <div key={j} className="semaine-jour">
            <div className="ligne">
              <button type="button" className="infos" disabled={!ouvert} aria-expanded={edite === j}
                onClick={() => setEdite(edite === j ? null : j)} aria-label={`${JOURS[j]} : ${ouvert ? "modifier les heures" : "fermé"}`}>
                <span className="nom">{JOURS[j]}</span>
                {ouvert ? (
                  <span className="plages">{plages.map((p, i) => <span key={i}>{p.starts} – {p.ends}</span>)}</span>
                ) : <span className="ferme">Fermé</span>}
              </button>
              <label className="bascule">
                <input type="checkbox" role="switch" aria-label={`${JOURS[j]} ouvert`} checked={ouvert}
                  onChange={(e) => { maj(j, e.target.checked ? [{ starts: "09:00", ends: "19:00" }] : []); setEdite(e.target.checked ? j : null); }} />
                <span className="piste" aria-hidden="true" />
              </label>
            </div>
            {edite === j && ouvert ? (
              <div className="edition">
                {plages.map((p, i) => (
                  <div key={i} className="plage">
                    <input type="time" aria-label={`${JOURS[j]}, début de la plage ${i + 1}`} value={p.starts} step={300}
                      onChange={(e) => maj(j, plages.map((x, k) => k === i ? { ...x, starts: e.target.value } : x))} />
                    <span aria-hidden="true">–</span>
                    <input type="time" aria-label={`${JOURS[j]}, fin de la plage ${i + 1}`} value={p.ends} step={300}
                      onChange={(e) => maj(j, plages.map((x, k) => k === i ? { ...x, ends: e.target.value } : x))} />
                    {plages.length > 1 ? (
                      <button type="button" className="croix" aria-label={`Supprimer cette plage du ${JOURS[j]}`} onClick={() => maj(j, plages.filter((_, k) => k !== i))}>
                        <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                      </button>
                    ) : null}
                  </div>
                ))}
                {plages.length === 1 ? (
                  <button type="button" className="mini" onClick={() => {
                    const p = plages[0];
                    if (p.starts < "12:00" && p.ends > "14:00") maj(j, [{ starts: p.starts, ends: "12:00" }, { starts: "14:00", ends: p.ends }]);
                    else onErreur(`${JOURS[j]} : modifiez les heures, la pause se place entre 12:00 et 14:00.`);
                  }}>+ Ajouter une pause</button>
                ) : null}
              </div>
            ) : null}
          </div>
        );
      })}
    </div>
  );
}
