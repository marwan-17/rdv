"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { Icone } from "@/components/ui/Icone";
import { addDays, fromMin, parisDay, parisTime, toMin, weekday } from "@/lib/time";
import { etiquetteJour, moisAnnee } from "@/lib/creneaux";
import { libelleDuree } from "@/lib/metiers";
import type { Absence, Ligne, Rdv } from "@/lib/espace/types";
import { dureeMin, heure, LIBELLE_STATUT, nomClient } from "@/lib/espace/format";
import { useEspace } from "./Contexte";
import { FicheRdv, Planifier } from "./FicheRdv";

const PX_HEURE = 64;

function lundi(jour: string): string {
  return addDays(jour, -((weekday(jour) + 6) % 7));
}

/** Agenda : jour par jour, en liste ou en calendrier, par barbier ou toute l'équipe. */
export function Agenda() {
  const { ctx, api } = useEspace();
  const auj = parisDay(new Date());
  const [jour, setJour] = useState(auj);
  const [filtre, setFiltre] = useState<string | null>(null); // null = tous
  const [mode, setMode] = useState<"liste" | "calendrier">(ctx.gerant ? "calendrier" : "liste");
  const [rdv, setRdv] = useState<Rdv[] | null>(null);
  const [absences, setAbsences] = useState<Absence[]>([]);
  const [heures, setHeures] = useState<Record<string, Ligne[]>>({});
  const [ouvert, setOuvert] = useState<Rdv | null>(null);
  const [planifier, setPlanifier] = useState(false);
  const debutSemaine = lundi(jour);

  const charger = useCallback(() => {
    setRdv(null);
    api.rdvEntre(debutSemaine, addDays(debutSemaine, 6)).then(setRdv).catch(() => setRdv([]));
  }, [api, debutSemaine]);
  useEffect(() => { charger(); }, [charger]);
  useEffect(() => {
    api.absences().then(setAbsences).catch(() => setAbsences([]));
    const ids = ctx.gerant ? ctx.membres.filter((m) => m.bookable).map((m) => m.id) : [ctx.moi.id];
    Promise.all(ids.map(async (id) => [id, await api.horairesMembre(id)] as const))
      .then((l) => setHeures(Object.fromEntries(l))).catch(() => {});
  }, [api, ctx.gerant, ctx.membres, ctx.moi.id]);

  const membres = ctx.gerant ? ctx.membres.filter((m) => m.bookable || (rdv ?? []).some((r) => r.member_id === m.id)) : [ctx.moi];
  const colonnes = filtre ? membres.filter((m) => m.id === filtre) : membres;
  const duJour = (rdv ?? []).filter((r) => parisDay(new Date(r.starts_at)) === jour && r.status !== "cancelled"
    && colonnes.some((m) => m.id === r.member_id));
  const parJour = (j: string) => (rdv ?? []).filter((r) => parisDay(new Date(r.starts_at)) === j && r.status !== "cancelled").length;

  // Plage affichée : des premières aux dernières heures d'ouverture du jour (9:00-19:00 par défaut).
  const { debut, fin } = useMemo(() => {
    const lignes = colonnes.flatMap((m) => (heures[m.id] ?? []).filter((h) => h.weekday === weekday(jour)));
    let d = lignes.length ? Math.min(...lignes.map((h) => toMin(h.starts))) : 9 * 60;
    let f = lignes.length ? Math.max(...lignes.map((h) => toMin(h.ends))) : 19 * 60;
    for (const r of duJour) {
      d = Math.min(d, toMin(parisTime(new Date(r.starts_at))));
      f = Math.max(f, toMin(parisTime(new Date(r.ends_at))));
    }
    return { debut: Math.floor(d / 60) * 60, fin: Math.ceil(f / 60) * 60 };
  }, [colonnes, heures, jour, duJour]);

  const y = (min: number) => ((min - debut) / 60) * PX_HEURE;
  const maintenant = toMin(parisTime(new Date()));

  return (
    <div className="pile" style={{ gap: 16 }}>
      <div className="rang" style={{ justifyContent: "space-between", alignItems: "flex-end" }}>
        <div className="pile serree">
          <span className="surtitre">{moisAnnee(jour)}</span>
          <TitreDegressif texte="Agenda" />
        </div>
        <button className="btn" onClick={() => setPlanifier(true)} aria-label="Planifier un rendez-vous"><Icone nom="plus" /> <span className="ordi-seul-inline">Planifier</span></button>
      </div>

      <div className="rang" style={{ flexWrap: "nowrap", gap: 6 }}>
        <button className="croix" aria-label="Semaine précédente" onClick={() => setJour(addDays(debutSemaine, -7))}>‹</button>
        <div className="bande-jours semaine" role="tablist" aria-label="Jour" style={{ flex: 1 }}>
          {Array.from({ length: 7 }, (_, i) => addDays(debutSemaine, i)).map((j) => {
            const e = etiquetteJour(j);
            const n = parJour(j);
            return (
              <button key={j} role="tab" aria-selected={j === jour} className="jour-pastille" onClick={() => setJour(j)} data-aujourdhui={j === auj || undefined}>
                <span className="court">{e.court}</span><span className="numero">{e.numero}</span>
                <span className="points" aria-label={`${n} rendez-vous`}>{n ? "•".repeat(Math.min(n, 3)) : "\u00a0"}</span>
              </button>
            );
          })}
        </div>
        <button className="croix" aria-label="Semaine suivante" onClick={() => setJour(addDays(debutSemaine, 7))}>›</button>
      </div>

      <div className="barre-agenda">
        {ctx.gerant && membres.length > 1 ? (
          <div className="puces-membres" role="radiogroup" aria-label="Barbier" style={{ flex: 1 }}>
            <button role="radio" aria-checked={filtre === null} className="puce-membre sans-avatar" onClick={() => setFiltre(null)}>Tous</button>
            {membres.map((m) => (
              <button key={m.id} role="radio" aria-checked={filtre === m.id} className="puce-membre" onClick={() => setFiltre(m.id)}>
                <span className="avatar" aria-hidden="true">{m.first_name[0]}</span>{m.first_name}
              </button>
            ))}
          </div>
        ) : <span className="legende">{duJour.length} rendez-vous{duJour.length ? ` · fin à ${heure(duJour[duJour.length - 1].ends_at)}` : ""}</span>}
        <div className="bascule" role="group" aria-label="Affichage">
          <button aria-pressed={mode === "liste"} onClick={() => setMode("liste")}>Liste</button>
          <button aria-pressed={mode === "calendrier"} onClick={() => setMode("calendrier")}>Calendrier</button>
        </div>
      </div>

      {rdv === null ? <p className="legende">Chargement…</p> : null}

      {rdv && mode === "liste" ? (
        <div className="pile serree">
          {duJour.length === 0 ? <p className="message">Aucun rendez-vous ce jour-là.</p> : null}
          {duJour.map((r, i) => {
            const suivant = duJour[i + 1];
            const trou = suivant && colonnes.length === 1 ? toMin(parisTime(new Date(suivant.starts_at))) - toMin(parisTime(new Date(r.ends_at))) : 0;
            const m = ctx.membres.find((x) => x.id === r.member_id);
            return (
              <div key={r.id} className="pile serree">
                <button className="ligne-rdv" data-statut={r.status} onClick={() => setOuvert(r)}>
                  <span className="chiffre heure">{heure(r.starts_at)}</span>
                  <span className="pile serree" style={{ gap: 0, flex: 1, minWidth: 0 }}>
                    <strong>{nomClient(r)}</strong>
                    <span className="legende">{r.service_title} · {libelleDuree(dureeMin(r))}{r.source !== "web" ? ` · ${r.source === "phone" ? "par téléphone" : "au comptoir"}` : ""}</span>
                  </span>
                  {r.status !== "confirmed" ? <span className="badge contour">{LIBELLE_STATUT[r.status]}</span> : null}
                  {ctx.gerant && colonnes.length > 1 ? <span className="avatar petit" aria-label={m?.first_name}>{m?.first_name[0]}</span> : null}
                </button>
                {trou >= 30 ? <div className="trou legende"><span className="chiffre">{heure(r.ends_at)}</span> Libre jusqu&apos;à {heure(suivant.starts_at)}</div> : null}
              </div>
            );
          })}
        </div>
      ) : null}

      {rdv && mode === "calendrier" ? (
        <div className="calendrier" style={{ ["--colonnes" as string]: colonnes.length }}>
          <div className="cal-entete">
            <span />
            {colonnes.map((m) => (
              <span key={m.id} className="rang" style={{ gap: 6, flexWrap: "nowrap" }}><span className="avatar petit" aria-hidden="true">{m.first_name[0]}</span>{m.first_name}</span>
            ))}
          </div>
          <div className="cal-corps" style={{ height: y(fin) + 8 }}>
            <div className="cal-heures">
              {Array.from({ length: (fin - debut) / 60 + 1 }, (_, i) => debut + i * 60).map((h) => (
                <span key={h} style={{ top: y(h) }}>{fromMin(h)}</span>
              ))}
            </div>
            {colonnes.map((m) => {
              const plages = (heures[m.id] ?? []).filter((h) => h.weekday === weekday(jour)).sort((a, b) => a.starts.localeCompare(b.starts));
              // Zones fermées (avant, entre et après les plages) hachurées.
              const fermes: [number, number, string][] = [];
              let cur = debut;
              for (const p of plages) { if (toMin(p.starts) > cur) fermes.push([cur, toMin(p.starts), cur === debut ? "" : "Pause"]); cur = Math.max(cur, toMin(p.ends)); }
              if (cur < fin) fermes.push([cur, fin, plages.length ? "" : "Fermé"]);
              const abs = absences.filter((a) => (a.member_id === null || a.member_id === m.id)
                && parisDay(new Date(a.starts_at)) <= jour && parisDay(new Date(new Date(a.ends_at).getTime() - 1)) >= jour);
              return (
                <div key={m.id} className="cal-colonne">
                  {Array.from({ length: (fin - debut) / 60 }, (_, i) => <div key={i} className="cal-ligne" style={{ top: y(debut + i * 60) }} />)}
                  {fermes.map(([a, b, t]) => <div key={a} className="cal-ferme" style={{ top: y(a), height: y(b) - y(a) }}>{t && b - a >= 30 ? <span>{t}</span> : null}</div>)}
                  {abs.map((a) => {
                    const da = parisDay(new Date(a.starts_at)) < jour ? debut : toMin(parisTime(new Date(a.starts_at)));
                    const fa = parisDay(new Date(a.ends_at)) > jour ? fin : toMin(parisTime(new Date(a.ends_at)));
                    return <div key={a.id} className="cal-ferme" style={{ top: y(Math.max(da, debut)), height: y(Math.min(fa, fin)) - y(Math.max(da, debut)) }}><span>{a.reason || "Absent"}</span></div>;
                  })}
                  {duJour.filter((r) => r.member_id === m.id).map((r) => {
                    const a = toMin(parisTime(new Date(r.starts_at)));
                    const h = Math.max(y(a + dureeMin(r)) - y(a) - 2, 22);
                    return (
                      <button key={r.id} className="cal-rdv" data-statut={r.status} style={{ top: y(a) + 1, height: h }} onClick={() => setOuvert(r)}>
                        <strong>{nomClient(r)}</strong>
                        {h > 36 ? <span>{heure(r.starts_at)} · {r.service_title}</span> : null}
                      </button>
                    );
                  })}
                  {jour === auj && maintenant > debut && maintenant < fin ? <div className="cal-maintenant" style={{ top: y(maintenant) }} /> : null}
                </div>
              );
            })}
          </div>
        </div>
      ) : null}
      {mode === "calendrier" && colonnes.length > 2 ? <p className="legende mobile-seul">Faites glisser pour voir toute l&apos;équipe →</p> : null}

      <FicheRdv rdv={ouvert} onFermer={() => setOuvert(null)} onChange={charger} />
      <Planifier ouverte={planifier} onFermer={() => setPlanifier(false)} onAjout={charger} />
    </div>
  );
}
