"use client";
import { JOURS, ORDRE_JOURS, type Semaine } from "@/lib/metiers";
import type { Ligne } from "@/lib/espace/types";

export function lignesDepuisSemaine(s: Semaine): Ligne[] {
  return s.flatMap((plages, weekday) => plages.map((p) => ({ weekday, starts: p.starts, ends: p.ends })));
}

/** Jours de la semaine avec une ou deux plages (pause), du lundi au dimanche. */
export function EditeurSemaine({ semaine, onChange, onErreur, jours = ORDRE_JOURS }: {
  semaine: Semaine; onChange: (s: Semaine) => void; onErreur: (m: string) => void; jours?: number[];
}) {
  function maj(j: number, plages: Semaine[number]) {
    const s = semaine.map((x) => [...x]);
    s[j] = plages;
    onChange(s);
  }
  return (
    <div className="carte bord" style={{ padding: "4px 16px" }}>
      {jours.map((j) => {
        const plages = semaine[j] ?? [];
        return (
          <div key={j} className="jour">
            <span className="nom">{JOURS[j]}</span>
            <div className="plages">
              {plages.length === 0 ? (
                <div className="plage">
                  <span className="secondaire" style={{ flex: 1 }}>Fermé</span>
                  <button type="button" className="mini" onClick={() => maj(j, [{ starts: "09:00", ends: "19:00" }])}>Ouvrir</button>
                </div>
              ) : plages.map((p, i) => (
                <div key={i} className="plage">
                  <input type="time" aria-label={`${JOURS[j]}, début de la plage ${i + 1}`} value={p.starts} step={300}
                    onChange={(e) => maj(j, plages.map((x, k) => k === i ? { ...x, starts: e.target.value } : x))} />
                  <span aria-hidden="true">–</span>
                  <input type="time" aria-label={`${JOURS[j]}, fin de la plage ${i + 1}`} value={p.ends} step={300}
                    onChange={(e) => maj(j, plages.map((x, k) => k === i ? { ...x, ends: e.target.value } : x))} />
                  <button type="button" className="croix" aria-label={plages.length > 1 ? `Supprimer cette plage du ${JOURS[j]}` : `Fermer le ${JOURS[j]}`}
                    onClick={() => maj(j, plages.filter((_, k) => k !== i))}>
                    <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                  </button>
                </div>
              ))}
              {plages.length === 1 ? (
                <button type="button" className="mini" style={{ alignSelf: "flex-start" }} onClick={() => {
                  const p = plages[0];
                  if (p.starts < "12:00" && p.ends > "14:00") maj(j, [{ starts: p.starts, ends: "12:00" }, { starts: "14:00", ends: p.ends }]);
                  else onErreur(`${JOURS[j]} : modifiez les heures, la pause se place entre 12:00 et 14:00.`);
                }}>+ Pause</button>
              ) : null}
            </div>
          </div>
        );
      })}
    </div>
  );
}
