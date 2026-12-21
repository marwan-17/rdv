"use client";
import { locale, t } from "@/lib/i18n";
import { fmtPrice } from "@/lib/time";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRafraichir } from "./useRafraichir";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { addDays, fromMin, parisDay, parisTime, toMin, weekday } from "@/lib/time";
import { etiquetteJour, moisAnnee } from "@/lib/creneaux";
import { libelleDuree } from "@/lib/metiers";
import type { Absence, Ligne, Rdv } from "@/lib/espace/types";
import { dureeMin, heure, LIBELLE_STATUT, nomClient } from "@/lib/espace/format";
import { useEspace } from "./Contexte";
import { FicheRdv, Planifier } from "./FicheRdv";

const PX_HEURE = 64;

const FLECHE_G = <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
const FLECHE_D = <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>;
function titreJour(j: string) {
  const s = new Intl.DateTimeFormat(locale(), { weekday: "long", day: "numeric", timeZone: "UTC" }).format(new Date(`${j}T12:00:00Z`));
  return s.charAt(0).toUpperCase() + s.slice(1);
}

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
  useEffect(() => {
    const ouvrir = () => setPlanifier(true);
    window.addEventListener("espace:planifier", ouvrir);
    if (window.location.hash === "#planifier") { setPlanifier(true); history.replaceState(null, "", window.location.pathname + window.location.search); }
    return () => window.removeEventListener("espace:planifier", ouvrir);
  }, []);
  // Ouverture d'un RDV précis (toucher une notification : /espace/agenda?rdv=…&jour=AAAA-MM-JJ).
  const voulu = useRef<string | null>(null);
  useEffect(() => {
    const q = new URLSearchParams(window.location.search);
    const j = q.get("jour");
    voulu.current = q.get("rdv");
    if (j && /^\d{4}-\d{2}-\d{2}$/.test(j)) setJour(j);
    if (q.has("rdv") || q.has("jour")) history.replaceState(null, "", window.location.pathname + window.location.hash);
  }, []);
  useEffect(() => {
    if (!voulu.current || !rdv) return;
    const r = rdv.find((x) => x.id === voulu.current);
    if (r) { voulu.current = null; setOuvert(r); }
  }, [rdv]);
  const debutSemaine = lundi(jour);
  const [ordi, setOrdi] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 900px)");
    const maj = () => setOrdi(mq.matches);
    maj(); mq.addEventListener("change", maj);
    return () => mq.removeEventListener("change", maj);
  }, []);
  const pxHeure = ordi ? 46 : PX_HEURE;

  const charger = useCallback(() => {
    setRdv(null);
    api.rdvEntre(debutSemaine, addDays(debutSemaine, 6)).then(setRdv).catch(() => setRdv([]));
  }, [api, debutSemaine]);
  useEffect(() => { charger(); }, [charger]);
  // Mise à jour discrète (sans « Chargement… ») : un RDV ajouté depuis l'appli ou un autre écran apparaît tout seul.
  useRafraichir(useCallback(() => {
    api.rdvEntre(debutSemaine, addDays(debutSemaine, 6)).then(setRdv).catch(() => {});
  }, [api, debutSemaine]));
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

  const prochainRdv = (rdv ?? []).filter((r) => r.status === "confirmed" && new Date(r.ends_at).getTime() > Date.now()).sort((x, z) => x.starts_at.localeCompare(z.starts_at))[0];
  const y = (min: number) => ((min - debut) / 60) * pxHeure;
  const maintenant = toMin(parisTime(new Date()));

  return (
    <div className="es-agenda">
      <div className="es-entete">
        <div className="textes">
          <span className="date">{moisAnnee(jour)}</span>
          <TitreDegressif texte={t("Agenda")} className="es-titre mobile-titre" />
          <TitreDegressif texte={`${titreJour(jour).replace(/\.$/, "")}.`} className="es-titre ordi-titre" />
        </div>
        <div className="es-actions">
          <div className="es-nav-jour">
            <button type="button" className="es-rond" aria-label={t("Jour précédent")} onClick={() => setJour(addDays(jour, -1))}>{FLECHE_G}</button>
            <button type="button" className="es-rond" aria-label={t("Jour suivant")} onClick={() => setJour(addDays(jour, 1))}>{FLECHE_D}</button>
            <button type="button" className="es-auj" disabled={jour === auj} onClick={() => setJour(auj)}>{t("Aujourd'hui")}</button>
          </div>
          <div className="es-vues" role="tablist" aria-label={t("Affichage de l'agenda")}>
            <button role="tab" aria-selected={mode === "liste"} aria-label={t("Liste")} onClick={() => setMode("liste")}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 7h12M8 12h12M8 17h12M4 7h.01M4 12h.01M4 17h.01" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
            </button>
            <button role="tab" aria-selected={mode === "calendrier"} aria-label={t("Calendrier")} onClick={() => setMode("calendrier")}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="5" width="16" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M4 10h16M9 3v4M15 3v4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
          </div>
          <button type="button" className="es-rond noir" onClick={() => setPlanifier(true)} aria-label={t("Planifier un rendez-vous")}>
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>
          </button>
        </div>
      </div>

      <div className="es-semaine" role="tablist" aria-label={t("Jour")}
        onTouchStart={(e) => { (e.currentTarget as HTMLElement).dataset.x = String(e.touches[0].clientX); }}
        onTouchEnd={(e) => {
          const x0 = Number((e.currentTarget as HTMLElement).dataset.x ?? 0); const dx = e.changedTouches[0].clientX - x0;
          if (Math.abs(dx) > 60) setJour(addDays(debutSemaine, dx < 0 ? 7 : -7));
        }}>
        <button className="fleche" aria-label={t("Semaine précédente")} onClick={() => setJour(addDays(debutSemaine, -7))}>‹</button>
        {Array.from({ length: 7 }, (_, i) => addDays(debutSemaine, i)).map((j) => {
          const e = etiquetteJour(j);
          const n = parJour(j);
          return (
            <button key={j} role="tab" aria-selected={j === jour} className="jour" onClick={() => setJour(j)} data-passe={j < auj || undefined}
              aria-label={`${e.court} ${e.numero}, ${t("{n} rendez-vous", { n })}`}>
              <span className="court">{e.court}{n ? <em className="nb"> ({n})</em> : null}</span><span className="numero">{e.numero}</span>
            </button>
          );
        })}
        <button className="fleche" aria-label={t("Semaine suivante")} onClick={() => setJour(addDays(debutSemaine, 7))}>›</button>
      </div>

      {ctx.gerant && membres.length > 1 ? (
        <div className="es-filtres" role="tablist" aria-label={t("Choisir l'agenda")}>
          <button role="tab" aria-selected={filtre === null} onClick={() => setFiltre(null)}>{t("Tous")}</button>
          {membres.map((m) => (
            <button key={m.id} role="tab" aria-selected={filtre === m.id} onClick={() => setFiltre(m.id)}>
              <span className="mini-rond" aria-hidden="true">{m.first_name[0]}</span>{m.first_name}
            </button>
          ))}
        </div>
      ) : <span className="legende">{t("{n} rendez-vous", { n: duJour.length })}{duJour.length ? ` · ${t("fin à {heure}", { heure: heure(duJour[duJour.length - 1].ends_at) })}` : ""}</span>}

      {rdv === null ? <p className="legende">{t("Chargement…")}</p> : null}

      {rdv && mode === "liste" ? (
        <div className="es-liste-agenda">
        <div className="pile serree">
          {duJour.length === 0 ? <p className="message">{t("Aucun rendez-vous ce jour-là.")}</p> : null}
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
                    <span className="legende">{r.service_title} · {libelleDuree(dureeMin(r))}{r.source !== "web" ? ` · ${r.source === "phone" ? t("par téléphone") : t("au comptoir")}` : ""}</span>
                  </span>
                  {r.status !== "confirmed" ? <span className="badge contour">{LIBELLE_STATUT[r.status]}</span> : null}
                  {ctx.gerant && colonnes.length > 1 ? <span className="avatar petit" aria-label={m?.first_name}>{m?.first_name[0]}</span> : null}
                </button>
                {trou >= 30 ? <div className="trou legende"><span className="chiffre">{heure(r.ends_at)}</span> {t("Libre jusqu'à {heure}", { heure: heure(suivant.starts_at) })}</div> : null}
              </div>
            );
          })}
        </div>
        {!ctx.gerant ? (
          <aside className="es-aside es-ordi">
            {prochainRdv ? (
              <button type="button" className="es-noire es-prochain" onClick={() => setOuvert(prochainRdv)}>
                <span className="haut"><span>{t("Prochain client")}</span></span>
                <strong>{heure(prochainRdv.starts_at)}</strong>
                <span>{nomClient(prochainRdv)} · {prochainRdv.service_title}</span>
                <small>{libelleDuree(dureeMin(prochainRdv))}{prochainRdv.price_cents != null ? ` · ${fmtPrice(prochainRdv.price_cents)}` : ""}</small>
              </button>
            ) : null}
            <div className="es-bloc">
              <div className="es-section"><strong>{t("Cette semaine")}</strong></div>
              {Array.from({ length: 7 }, (_, k) => addDays(debutSemaine, k)).filter((j) => j >= auj && parJour(j) > 0).map((j) => (
                <div key={j} className="es-semaine-ligne"><span>{etiquetteJour(j).court} {etiquetteJour(j).numero}</span><span>{t("{n} RDV", { n: parJour(j) })}</span></div>
              ))}
            </div>
            <p className="es-note">{t("Les réglages, l'équipe et l'abonnement sont gérés par {nom}.", { nom: ctx.membres.find((m) => m.role === "owner")?.first_name ?? t("le gérant") })}</p>
          </aside>
        ) : null}
        </div>
      ) : null}

      {rdv && mode === "calendrier" ? (
        <div className="calendrier" style={{ ["--colonnes" as string]: colonnes.length }}>
          <div className="cal-entete">
            <span />
            {colonnes.map((m) => (
              <span key={m.id}><i className="mini-rond" aria-hidden="true">{m.first_name[0]}</i>{m.first_name}</span>
            ))}
          </div>
          <div className="cal-corps" style={{ height: y(fin) + 8 }}>
            <div className="cal-heures">
              {Array.from({ length: (fin - debut) / 60 + 1 }, (_, i) => debut + i * 60).map((h) => (
                <span key={h} style={{ top: y(h) }}><em>{fromMin(h)}</em></span>
              ))}
            </div>
            {colonnes.map((m) => {
              const plages = (heures[m.id] ?? []).filter((h) => h.weekday === weekday(jour)).sort((a, b) => a.starts.localeCompare(b.starts));
              // Zones fermées (avant, entre et après les plages) hachurées.
              const fermes: [number, number, string][] = [];
              let cur = debut;
              for (const p of plages) { if (toMin(p.starts) > cur) fermes.push([cur, toMin(p.starts), cur === debut ? "" : t("Pause")]); cur = Math.max(cur, toMin(p.ends)); }
              if (cur < fin) fermes.push([cur, fin, plages.length ? "" : t("Fermé")]);
              const abs = absences.filter((a) => (a.member_id === null || a.member_id === m.id)
                && parisDay(new Date(a.starts_at)) <= jour && parisDay(new Date(new Date(a.ends_at).getTime() - 1)) >= jour);
              return (
                <div key={m.id} className="cal-colonne">
                  {Array.from({ length: (fin - debut) / 60 }, (_, i) => <div key={i} className="cal-ligne" style={{ top: y(debut + i * 60) }} />)}
                  {fermes.map(([a, b, txt]) => <div key={a} className="cal-ferme" style={{ top: y(a), height: y(b) - y(a) }}>{txt && b - a >= 30 ? <span>{txt}</span> : null}</div>)}
                  {abs.map((a) => {
                    const da = parisDay(new Date(a.starts_at)) < jour ? debut : toMin(parisTime(new Date(a.starts_at)));
                    const fa = parisDay(new Date(a.ends_at)) > jour ? fin : toMin(parisTime(new Date(a.ends_at)));
                    return <div key={a.id} className="cal-ferme" style={{ top: y(Math.max(da, debut)), height: y(Math.min(fa, fin)) - y(Math.max(da, debut)) }}><span>{a.reason || t("Absent")}</span></div>;
                  })}
                  {duJour.filter((r) => r.member_id === m.id).map((r) => {
                    const a = toMin(parisTime(new Date(r.starts_at)));
                    const h = Math.max(y(a + dureeMin(r)) - y(a) - 2, 22);
                    return (
                      <button key={r.id} className="cal-rdv" data-statut={r.status} data-court={h <= 36 || undefined} data-encours={jour === auj && maintenant >= a && maintenant < a + dureeMin(r) ? "true" : undefined} style={{ top: y(a) + 1, height: h }} onClick={() => setOuvert(r)}>
                        <strong>{nomClient(r)}</strong>
                        {ordi ? <span>{r.service_title}</span> : h > 36 ? <span>{heure(r.starts_at)} · {r.service_title}</span> : <span>{heure(r.starts_at)}</span>}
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
      {mode === "calendrier" && colonnes.length > 2 ? <p className="legende mobile-seul">{t("Faites glisser pour voir toute l'équipe")} →</p> : null}

      <FicheRdv rdv={ouvert} onFermer={() => setOuvert(null)} onChange={charger} />
      <Planifier ouverte={planifier} onFermer={() => setPlanifier(false)} onAjout={charger} />
    </div>
  );
}
