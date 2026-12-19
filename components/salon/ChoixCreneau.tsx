"use client";
import { Creneaux } from "@/components/ui/Choix";
import { useEffect, useState } from "react";
import { grouperCreneaux, etiquetteJour, moisAnnee, type CreneauBrut, type JourDispo } from "@/lib/creneaux";
import { parisDay } from "@/lib/time";
import { t } from "@/lib/i18n";

export type MembrePublic = { id: string; first_name: string };
export type Selection = { starts_at: string; jour: string; heure: string; membreChoisi: string | null; membresLibres: string[] };

/**
 * Choix « avec qui » + jour + heure (maquette client écran 2).
 * `charger` renvoie les créneaux libres sur 14 jours pour un membre (ou nul = peu importe).
 */
export function ChoixCreneau({ membres, membreInitial = null, resume, charger, selection, onSelection }: {
  membres: MembrePublic[];
  membreInitial?: string | null;
  resume: string;                 // « Coupe + barbe · 45 min »
  charger: (membre: string | null) => Promise<CreneauBrut[]>;
  selection: Selection | null;
  onSelection: (s: Selection | null) => void;
}) {
  const [membre, setMembre] = useState<string | null>(membres.length === 1 ? membres[0].id : membreInitial);
  const [jours, setJours] = useState<JourDispo[] | null>(null);
  const [jour, setJour] = useState<string | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    let annule = false;
    setJours(null); setErreur(false);
    charger(membre).then((liste) => {
      if (annule) return;
      const g = grouperCreneaux(liste);
      setJours(g);
      setJour((j) => (j && g.some((x) => x.jour === j) ? j : g[0]?.jour ?? null));
    }).catch(() => { if (!annule) setErreur(true); });
    return () => { annule = true; };
  }, [membre, charger]);

  const trouve = jours?.find((j) => j.jour === jour) ?? null;
  // Horaires toujours dans l'ordre (plusieurs membres peuvent mélanger 17:30 et 17:15).
  const minutes = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + (b || 0); };
  const duJour = trouve ? { ...trouve, horaires: [...trouve.horaires].sort((x, y) => minutes(x.heure) - minutes(y.heure)) } : null;
  // Bande continue de jours (les jours sans horaire libre restent visibles, grisés)
  const bande: string[] = [];
  if (jours && jours.length) {
    const d = new Date(`${parisDay(new Date())}T12:00:00Z`);
    const fin = jours[jours.length - 1].jour;
    for (let k = 0; k < 60; k++) {
      const iso = d.toISOString().slice(0, 10);
      bande.push(iso);
      if (iso >= fin && bande.length >= 5) break;
      d.setUTCDate(d.getUTCDate() + 1);
    }
  }
  const libres = new Set(jours?.map((j) => j.jour) ?? []);
  const choisie = selection?.jour === duJour?.jour ? selection?.heure : undefined;

  return (
    <>
      {membres.length > 1 ? (
        <div className="cl-bloc">
          <span className="cl-libelle">{t("Avec qui ?")}</span>
          <div className="cl-membres" role="radiogroup" aria-label={t("Avec qui ?")}>
            {membres.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={membre === m.id} className="cl-membre"
                onClick={() => { setMembre(m.id); onSelection(null); }}>
                <span className="rond" aria-hidden="true">{m.first_name[0]?.toUpperCase()}</span>{m.first_name}
              </button>
            ))}
            <button type="button" role="radio" aria-checked={membre === null} className="cl-membre"
              onClick={() => { setMembre(null); onSelection(null); }}>
              <span className="rond clair" aria-hidden="true">?</span>{t("Peu importe")}
            </button>
          </div>
        </div>
      ) : null}

      <div className="cl-bloc">
        <div className="cl-mois">
          <strong>{jour ? moisAnnee(jour) : "\u00a0"}</strong>
          <span>{resume}</span>
        </div>
        {erreur ? <p className="message erreur">{t("Impossible de charger les horaires. Vérifiez votre connexion.")}</p> : null}
        {jours === null && !erreur ? <p className="cl-libelle">{t("Recherche des horaires…")}</p> : null}
        {jours && jours.length === 0 ? (
          <p className="message">{membre ? t("Aucun horaire libre dans les deux prochaines semaines avec cette personne.") : t("Aucun horaire libre dans les deux prochaines semaines.")} {membre && membres.length > 1 ? t("Essayez « Peu importe ».") : t("Appelez le salon.")}</p>
        ) : null}
        {bande.length ? (
          <div className="cl-jours" role="tablist" aria-label={t("Jour")}>
            {bande.map((j) => {
              const e = etiquetteJour(j);
              const libre = libres.has(j);
              return (
                <button key={j} type="button" role="tab" aria-selected={j === jour} className="cl-jour" disabled={!libre}
                  onClick={() => { setJour(j); onSelection(null); }}>
                  <span className="court">{e.court}</span><span className="numero">{e.numero}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {duJour ? (
        <div className="cl-bloc">
          <div className="cl-horaires-tete">
            <span>{t("Horaires disponibles")}</span>
            {duJour.horaires.length > 6 ? <span>{t("Faites glisser")} →</span> : null}
          </div>
          <Creneaux heures={duJour.horaires.map((h) => h.heure)} choisi={choisie}
            onChoisir={(heure) => {
              const h = duJour.horaires.find((x) => x.heure === heure)!;
              onSelection({ starts_at: h.starts_at, jour: duJour.jour, heure, membreChoisi: membre, membresLibres: h.membres });
            }} />
        </div>
      ) : null}
    </>
  );
}
