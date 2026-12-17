"use client";
import { useEffect, useState } from "react";
import { Creneaux } from "@/components/ui/Choix";
import { grouperCreneaux, etiquetteJour, moisAnnee, type CreneauBrut, type JourDispo } from "@/lib/creneaux";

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

  const duJour = jours?.find((j) => j.jour === jour) ?? null;

  return (
    <div className="pile">
      {membres.length > 1 ? (
        <div className="pile serree">
          <span className="legende">Avec qui ?</span>
          <div className="puces-membres" role="radiogroup" aria-label="Avec qui ?">
            {membres.map((m) => (
              <button key={m.id} type="button" role="radio" aria-checked={membre === m.id} className="puce-membre"
                onClick={() => { setMembre(m.id); onSelection(null); }}>
                <span className="avatar" aria-hidden="true">{m.first_name[0]?.toUpperCase()}</span>{m.first_name}
              </button>
            ))}
            <button type="button" role="radio" aria-checked={membre === null} className="puce-membre"
              onClick={() => { setMembre(null); onSelection(null); }}>
              <span className="avatar clair" aria-hidden="true">?</span>Peu importe
            </button>
          </div>
        </div>
      ) : null}

      <div className="pile serree">
        <div className="rang" style={{ justifyContent: "space-between" }}>
          <span className="titre-s">{jour ? moisAnnee(jour) : "\u00a0"}</span>
          <span className="legende">{resume}</span>
        </div>
        {erreur ? <p className="message erreur">Impossible de charger les horaires. Vérifiez votre connexion.</p> : null}
        {jours === null && !erreur ? <p className="legende">Recherche des horaires…</p> : null}
        {jours && jours.length === 0 ? (
          <p className="message">Aucun horaire libre dans les deux prochaines semaines{membre ? " avec cette personne" : ""}. {membre && membres.length > 1 ? "Essayez « Peu importe »." : "Appelez le salon."}</p>
        ) : null}
        {jours && jours.length > 0 ? (
          <div className="bande-jours" role="tablist" aria-label="Jour">
            {jours.map((j) => {
              const e = etiquetteJour(j.jour);
              return (
                <button key={j.jour} type="button" role="tab" aria-selected={j.jour === jour} className="jour-pastille"
                  onClick={() => { setJour(j.jour); onSelection(null); }}>
                  <span className="court">{e.court}</span><span className="numero">{e.numero}</span>
                </button>
              );
            })}
          </div>
        ) : null}
      </div>

      {duJour ? (
        <div className="pile serree">
          <div className="rang" style={{ justifyContent: "space-between" }}>
            <span className="legende">Horaires disponibles</span>
            {duJour.horaires.length > 8 ? <span className="legende">Faites glisser →</span> : null}
          </div>
          <Creneaux
            heures={duJour.horaires.map((h) => h.heure)}
            choisi={selection?.jour === duJour.jour ? selection.heure : undefined}
            onChoisir={(heure) => {
              const h = duJour.horaires.find((x) => x.heure === heure)!;
              onSelection({ starts_at: h.starts_at, jour: duJour.jour, heure, membreChoisi: membre, membresLibres: h.membres });
            }}
          />
        </div>
      ) : null}
    </div>
  );
}
