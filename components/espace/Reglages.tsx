"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ, Interrupteur } from "@/components/ui/Champs";
import { Fenetre } from "@/components/ui/Fenetre";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { DUREES, JOURS, libelleDuree, ORDRE_JOURS, verifierSemaine, type Semaine } from "@/lib/metiers";
import { semaineDepuisLignes } from "@/lib/ouverture";
import { addDays, parisDay, parisToDate } from "@/lib/time";
import { messageErreur, type Absence, type Membre, type Prestation, type Salon } from "@/lib/espace/types";
import { jourCourtIso, heure } from "@/lib/espace/format";
import { metier } from "@/lib/metiers";
import { useEspace } from "./Contexte";
import { EditeurSemaine, lignesDepuisSemaine } from "./EditeurSemaine";

export const SECTIONS = ["horaires", "fermetures", "prestations", "equipe", "infos", "alertes", "regles", "abonnement", "profil", "mes-horaires", "absences"] as const;
export type Section = (typeof SECTIONS)[number];

/* ---------- Enregistrement automatique ---------- */
function useAuto() {
  const [etat, setEtat] = useState<"" | "en-cours" | "ok" | string>("");
  const enregistrer = useCallback(async (f: () => Promise<void>) => {
    setEtat("en-cours");
    try { await f(); setEtat("ok"); } catch (e) { setEtat(messageErreur(e)); }
  }, []);
  const texte = etat === "en-cours" ? "Enregistrement…" : etat === "ok" || etat === "" ? "Enregistré automatiquement" : etat;
  const erreur = etat && etat !== "ok" && etat !== "en-cours";
  return { enregistrer, pied: <p className={erreur ? "message erreur" : "es-auto"} role="status">{!erreur ? <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.2l2.8 2.8 6.2-6.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}{texte}</p> };
}

function Entete({ titre, intro, retour }: { titre: string; intro?: ReactNode; retour: string }) {
  return (
    <div className="es-sous-entete">
      <Retour href={retour} label="Réglages" />
      <TitreDegressif texte={titre} className="es-titre" />
      {intro ? <p className="es-intro">{intro}</p> : null}
    </div>
  );
}

/* ---------- Liste des réglages ---------- */
export function Reglages({ section, sousSection }: { section: Section | null; sousSection?: string }) {
  const { ctx, lien } = useEspace();
  const retour = lien("reglages");
  const defaut: Section = ctx.gerant ? "horaires" : "profil";
  const ouverte = section ?? defaut;
  const contenu = (() => {
    const props = { retour };
    switch (ouverte) {
      case "horaires": return <HorairesSalon {...props} />;
      case "fermetures": return <Fermetures {...props} />;
      case "absences": return <Fermetures {...props} />;
      case "prestations": return <Prestations {...props} />;
      case "equipe": return sousSection ? <HorairesMembre {...props} membreId={sousSection} retour={lien("reglages/equipe")} /> : <Equipe {...props} />;
      case "mes-horaires": return <HorairesMembre {...props} membreId={ctx.moi.id} />;
      case "infos": return <Infos {...props} />;
      case "alertes": return <Alertes {...props} />;
      case "regles": return <Regles {...props} />;
      case "abonnement": return <Abonnement {...props} />;
      case "profil": return <Profil {...props} />;
    }
  })();
  const actif = lien(`reglages/${ouverte}`);
  const n = ctx.membres.length;
  const ouvre = (ctx.salon.options.hours ?? []).map((h) => h.weekday);
  const jours = ORDRE_JOURS.filter((j) => ouvre.includes(j));
  const resumeJours = jours.length ? `${JOURS[jours[0]].slice(0, 3).toLowerCase()}. – ${JOURS[jours[jours.length - 1]].slice(0, 3).toLowerCase()}.` : "";
  const membresLabel = metier(ctx.salon.trade).membres;
  const membreLabel = metier(ctx.salon.trade).membre;
  const alertes = [ctx.salon.options.alerts?.push ? "téléphone" : "", ctx.salon.options.alerts?.email === false ? "" : "e-mail"].filter(Boolean).join(", ") || "aucune";
  return (
    <div className={`es-reglages-cadre${section ? " avec-section" : ""}`}>
    <div className="es-reglages">
      <div className="es-entete">
        <div className="textes">
          <span className="date">{ctx.salon.name}</span>
          <TitreDegressif texte="Réglages" className="es-titre" />
        </div>
      </div>
      {ctx.gerant ? (
        <>
          <Groupe titre="Votre salon">
            <Item actif={actif} href={lien("reglages/horaires")} titre="Horaires" detail={resumeJours} />
            <Item actif={actif} href={lien("reglages/fermetures")} titre="Fermetures, congés" />
            <Item actif={actif} href={lien("reglages/prestations")} titre="Prestations" detail={String(ctx.prestations.length)} />
            <Item actif={actif} href={lien("reglages/equipe")} titre="Équipe" detail={`${n} ${n > 1 ? membresLabel : membreLabel}`} />
            <Item actif={actif} href={lien("reglages/infos")} titre="Infos et photos" />
            <Item actif={actif} href={lien("reglages/regles")} titre="Règles de réservation" />
          </Groupe>
          <Groupe titre="Compte">
            <Item actif={actif} href={lien("reglages/alertes")} titre="Alertes" detail={alertes} />
            <Item actif={actif} href={lien("reglages/abonnement")} titre="Abonnement" detail={n >= 4 ? "29,99 € / mois" : "19,99 € / mois"} />
            <Deconnexion />
          </Groupe>
        </>
      ) : (
        <>
          <Groupe titre="Vous">
            <Item actif={actif} href={lien("reglages/profil")} titre="Mon profil" detail={ctx.moi.first_name} />
            <Item actif={actif} href={lien("reglages/mes-horaires")} titre="Mes horaires" detail={resumeJours} />
            <Item actif={actif} href={lien("reglages/absences")} titre="Mes absences" />
          </Groupe>
          <Groupe titre="Compte">
            <Item actif={actif} href={lien("reglages/alertes")} titre="Alertes" detail={alertes} />
            <Deconnexion />
          </Groupe>
          <p className="es-info gris es-verrou"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg><span>Horaires du salon, prestations, équipe et abonnement sont gérés par {ctx.membres.find((m) => m.role === "owner")?.first_name ?? "le gérant"}.</span></p>
        </>
      )}
    </div>
    <div className="es-reglages-section">{contenu}</div>
    </div>
  );
}

function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <>
      <span className="es-groupe">{titre}</span>
      <div className="es-liste menu">{children}</div>
    </>
  );
}
const CHEVRON = <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}><path d="M9 6l6 6-6 6" fill="none" stroke="#5F6064" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
function Item({ href, titre, detail, actif }: { href: string; titre: string; detail?: string; actif?: string }) {
  return <a href={href} aria-current={actif === href ? "page" : undefined}><span className="t">{titre}</span>{detail ? <span className="d">{detail}</span> : null}{CHEVRON}</a>;
}
function Deconnexion() {
  return <form action="/auth/deconnexion" method="post"><button><span className="t">Se déconnecter</span>{CHEVRON}</button></form>;
}

/* ---------- Horaires du salon ---------- */
function HorairesSalon({ retour }: { retour: string }) {
  const { api, setCtx } = useEspace();
  const [s, setS] = useState<Semaine | null>(null);
  const [erreur, setErreur] = useState("");
  const { enregistrer, pied } = useAuto();
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { api.horairesSalon().then((l) => setS(semaineDepuisLignes(l))); }, [api]);
  function changer(n: Semaine) {
    setS(n); setErreur("");
    clearTimeout(minuteur.current);
    const e = verifierSemaine(n);
    if (e) return setErreur(e);
    minuteur.current = setTimeout(() => enregistrer(async () => {
      const l = lignesDepuisSemaine(n);
      await api.reglerHorairesSalon(l);
      setCtx((c) => ({ ...c, salon: { ...c.salon, options: { ...c.salon.options, hours: l } } }));
    }), 700);
  }
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Vos horaires." intro="Ajoutez une pause en touchant « + Pause ». Les barbiers aux horaires personnalisés ne changent pas." retour={retour} />
      {s ? <EditeurSemaine semaine={s} onChange={changer} onErreur={setErreur} /> : <p className="legende">Chargement…</p>}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : pied}
    </div>
  );
}

/* ---------- Horaires d'un membre ---------- */
function HorairesMembre({ retour, membreId }: { retour: string; membreId: string }) {
  const { ctx, api, setCtx } = useEspace();
  const m = ctx.membres.find((x) => x.id === membreId);
  const [perso, setPerso] = useState(m?.custom_hours ?? false);
  const [s, setS] = useState<Semaine | null>(null);
  const [erreur, setErreur] = useState("");
  const { enregistrer, pied } = useAuto();
  const minuteur = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => { api.horairesMembre(membreId).then((l) => setS(semaineDepuisLignes(l))); }, [api, membreId]);
  if (!m) return <p className="message">Membre introuvable.</p>;
  const majCtx = (custom: boolean) => setCtx((c) => ({ ...c, membres: c.membres.map((x) => x.id === m.id ? { ...x, custom_hours: custom } : x) }));
  function basculer(v: boolean) {
    setPerso(v); setErreur("");
    enregistrer(async () => {
      if (v && s) await api.reglerHorairesMembre(m!.id, lignesDepuisSemaine(s));
      else {
        await api.reglerHorairesMembre(m!.id, null);
        setS(semaineDepuisLignes(await api.horairesMembre(m!.id)));
      }
      majCtx(v);
    });
  }
  function changer(n: Semaine) {
    setS(n); setErreur("");
    clearTimeout(minuteur.current);
    const e = verifierSemaine(n);
    if (e) return setErreur(e);
    minuteur.current = setTimeout(() => enregistrer(async () => { await api.reglerHorairesMembre(m!.id, lignesDepuisSemaine(n)); majCtx(true); }), 700);
  }
  const moi = m.id === ctx.moi.id;
  const fermes = s ? ORDRE_JOURS.filter((j) => !s[j].length).map((j) => JOURS[j].toLowerCase()) : [];
  return (
    <div className="pile colonne-reglage">
      <div className="es-sous-entete">
        <Retour href={retour} label={ctx.gerant ? "Équipe" : "Réglages"} />
        <div className="es-titre-membre">
          <span className="avatar grand" aria-hidden="true">{m.first_name[0]}</span>
          <TitreDegressif texte={moi ? "Mes horaires." : `Horaires de ${m.first_name}.`} className="es-titre" />
        </div>
      </div>
      <div className="es-seg" role="group" aria-label="Type d'horaires">
        <button type="button" aria-pressed={!perso} onClick={() => basculer(false)}>Comme le salon</button>
        <button type="button" aria-pressed={perso} onClick={() => basculer(true)}>Personnalisés</button>
      </div>
      {s ? (perso ? <EditeurSemaine semaine={s} onChange={changer} onErreur={setErreur} /> : (
        <div className="semaine">
          {ORDRE_JOURS.map((j) => (
            <div key={j} className="semaine-jour">
              <div className="ligne">
                <span className="nom-jour">{JOURS[j]}</span>
                <span className={s[j].length ? "plages" : "plages repos"}>{s[j].length ? s[j].map((p) => <span key={p.starts}>{p.starts} – {p.ends}</span>) : "Fermé"}</span>
              </div>
            </div>
          ))}
        </div>
      )) : <p className="legende">Chargement…</p>}
      <p className="es-note">{fermes.length && !perso ? `${cap(fermes.join(" et "))} : salon fermé. ` : ""}Vos clients ne voient que les créneaux où {moi ? "vous êtes" : `${m.first_name} est`} là.</p>
      {ctx.gerant ? (
        <label className="gp-ligne">
          <span className="texte"><strong>Prend des clients</strong><span>{moi ? "Vous apparaissez" : `${m.first_name} apparaît`} dans le choix du barbier</span></span>
          <span className="bascule"><input type="checkbox" role="switch" checked={m.bookable} onChange={(e) => { const v = e.target.checked; enregistrer(async () => {
            await api.majMembre(m.id, { bookable: v });
            setCtx((c) => ({ ...c, membres: c.membres.map((x) => x.id === m.id ? { ...x, bookable: v } : x) }));
          }); }} /><span className="piste" aria-hidden="true" /></span>
        </label>
      ) : null}
      {ctx.gerant && m.role !== "owner" ? (
        <a className="cl-lien" href={retour} onClick={(e) => { e.preventDefault(); if (!confirm(`Retirer ${m.first_name} de l'équipe ? Ses rendez-vous à venir restent dans l'agenda.`)) return; enregistrer(async () => {
          await api.retirerMembre(m.id);
          setCtx((c) => ({ ...c, membres: c.membres.filter((x) => x.id !== m.id) }));
          window.location.href = retour;
        }); }}>Retirer {m.first_name} de l&apos;équipe</a>
      ) : null}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : pied}
    </div>
  );
}
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

/* ---------- Fermetures et absences ---------- */
function Fermetures({ retour }: { retour: string }) {
  const { ctx, api } = useEspace();
  const [liste, setListe] = useState<Absence[] | null>(null);
  const [ajout, setAjout] = useState(false);
  const charger = useCallback(() => { api.absences().then(setListe).catch(() => setListe([])); }, [api]);
  useEffect(() => { charger(); }, [charger]);
  const nom = (a: Absence) => a.member_id ? ctx.membres.find((m) => m.id === a.member_id)?.first_name ?? "—" : "Tout le salon";
  const periode = (a: Absence) => {
    const d = new Date(a.starts_at), f = new Date(new Date(a.ends_at).getTime() - 1);
    const journee = heure(a.starts_at) === "00:00" && heure(a.ends_at) === "00:00";
    if (!journee) return `${jourCourtIso(d)}, ${heure(a.starts_at)} – ${heure(a.ends_at)}`;
    return parisDay(d) === parisDay(f) ? jourCourtIso(d) : `${jourCourtIso(d)} → ${jourCourtIso(f)}`;
  };
  if (ajout) return <AjoutFermeture onFermer={() => setAjout(false)} onAjout={charger} />;
  return (
    <div className="pile colonne-reglage">
      <Entete titre={ctx.gerant ? "Fermetures et congés." : "Mes absences."} retour={retour}
        intro={ctx.gerant ? "Ces jours-là, vos clients ne peuvent pas réserver." : `Vos clients ne pourront plus réserver avec vous sur ces créneaux. ${ctx.membres.find((m) => m.role === "owner")?.first_name ?? "Le gérant"} les voit dans l'agenda.`} />
      {liste === null ? <p className="legende">Chargement…</p> : null}
      {liste?.length === 0 ? <p className="es-vide">Aucune fermeture à venir.</p> : null}
      {liste?.map((a) => (
        <div key={a.id} className="es-fermeture">
          <span className="txt"><strong>{a.reason || (a.member_id ? `${nom(a)} absent` : "Fermé")}</strong><span>{periode(a)}</span></span>
          <span className="pastille">{a.member_id ? nom(a) : "Fermé"}</span>
          {ctx.gerant || a.member_id === ctx.moi.id ? (
            <button className="suppr" aria-label={`Supprimer ${a.reason || "cette fermeture"}`} onClick={async () => { await api.supprimerAbsence(a.id); charger(); }}>
              <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          ) : null}
        </div>
      ))}
      <button type="button" className="gp-ajout" onClick={() => setAjout(true)}>{ctx.gerant ? "+ Ajouter une fermeture" : "+ Bloquer une absence"}</button>
    </div>
  );
}

function AjoutFermeture({ onFermer, onAjout }: { onFermer: () => void; onAjout: () => void }) {
  const { ctx, api } = useEspace();
  const auj = parisDay(new Date());
  const [qui, setQui] = useState<string | null>(ctx.gerant ? null : ctx.moi.id);
  const [mode, setMode] = useState<"jours" | "heures">("jours");
  const [du, setDu] = useState(auj);
  const [au, setAu] = useState(auj);
  const [choixFin, setChoixFin] = useState(false);
  const [de, setDe] = useState("12:00");
  const [a, setA] = useState("14:00");
  const [motif, setMotif] = useState("");
  const [deja, setDeja] = useState<number | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const fin0 = mode === "jours" ? au : du;
  const debut = mode === "jours" ? parisToDate(du, "00:00") : parisToDate(du, de);
  const fin = mode === "jours" ? parisToDate(addDays(fin0, 1), "00:00") : parisToDate(du, a);
  const nbJours = Math.round((parisToDate(addDays(fin0, 1), "00:00").getTime() - parisToDate(du, "00:00").getTime()) / 86400000);
  const quiNom = qui === null ? "Tout le salon" : ctx.membres.find((m) => m.id === qui)?.first_name ?? "";
  const duree = mode === "jours" ? `${nbJours} jour${nbJours > 1 ? "s" : ""}` : `${de} – ${a}`;

  useEffect(() => {
    let annule = false;
    api.rdvEntre(du, fin0).then((l) => {
      if (annule) return;
      setDeja(l.filter((r) => r.status === "confirmed" && (qui === null || r.member_id === qui)
        && new Date(r.starts_at) < fin && new Date(r.ends_at) > debut).length);
    }).catch(() => setDeja(null));
    return () => { annule = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [du, au, de, a, mode, qui, api]);

  function toucher(j: string) {
    if (mode === "heures") { setDu(j); setAu(j); return; }
    if (!choixFin || j < du) { setDu(j); setAu(j); setChoixFin(true); }
    else { setAu(j); setChoixFin(false); }
  }

  async function ajouter() {
    if (fin <= debut) return setErreur("La fin doit être après le début.");
    setOccupe(true); setErreur("");
    try {
      await api.ajouterAbsence({ member_id: qui, starts_at: debut.toISOString(), ends_at: fin.toISOString(), reason: motif.trim() });
      onAjout(); onFermer();
    } catch (e) { setErreur(messageErreur(e)); } finally { setOccupe(false); }
  }

  return (
    <div className="pile colonne-reglage es-ajout-fermeture">
      <div className="es-sous-entete">
        <Retour onClick={onFermer} label="Fermetures" />
        <TitreDegressif texte={ctx.gerant ? "Ajouter une fermeture." : "Bloquer une absence."} className="es-titre" />
      </div>
      {ctx.gerant ? (
        <div className="es-puces" role="group" aria-label="Qui">
          <button type="button" aria-pressed={qui === null} onClick={() => setQui(null)}>Tout le salon</button>
          {ctx.membres.map((m) => <button type="button" key={m.id} aria-pressed={qui === m.id} onClick={() => setQui(m.id)}>{m.first_name}</button>)}
        </div>
      ) : null}
      <div className="es-seg" role="group" aria-label="Durée">
        <button type="button" aria-pressed={mode === "jours"} onClick={() => setMode("jours")}>Journées entières</button>
        <button type="button" aria-pressed={mode === "heures"} onClick={() => { setMode("heures"); setAu(du); setChoixFin(false); }}>Quelques heures</button>
      </div>
      <MiniCalendrier du={du} au={mode === "jours" ? au : du} min={auj} onChoisir={toucher} />
      <div className="es-resume">
        <span>{mode === "jours" ? (du === au ? `Le ${jourCourtIso(parisToDate(du, "12:00"))}` : `Du ${jourCourtIso(parisToDate(du, "12:00"))} au ${jourCourtIso(parisToDate(au, "12:00"))}`) : `Le ${jourCourtIso(parisToDate(du, "12:00"))}`}</span>
        <b>{mode === "jours" ? duree : ""}</b>
      </div>
      {mode === "heures" ? (
        <div className="es-heures">
          <label>De<input type="time" value={de} step={300} onChange={(e) => setDe(e.target.value)} /></label>
          <label>À<input type="time" value={a} step={300} onChange={(e) => setA(e.target.value)} /></label>
        </div>
      ) : null}
      <label className="es-motif">
        <span>Motif</span>
        <input value={motif} maxLength={80} onChange={(e) => setMotif(e.target.value)} placeholder={ctx.gerant ? "Noël, congés…" : "Formation…"} />
        <small>facultatif</small>
      </label>
      {deja ? <p className="es-info gris">{deja} rendez-vous {deja > 1 ? "sont déjà pris" : "est déjà pris"} {mode === "jours" ? "ces jours-là" : "sur ces heures"}. Ils restent dans l&apos;agenda : prévenez les clients depuis leur fiche.</p> : null}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <div className="es-pilule-bas">
        <DoublePilule gauche={quiNom} droite={duree}>
          <Bouton bloc disabled={occupe} onClick={ajouter}>{occupe ? "Ajout…" : ctx.gerant ? "Ajouter la fermeture" : "Bloquer l'absence"}</Bouton>
        </DoublePilule>
      </div>
    </div>
  );
}

const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
function MiniCalendrier({ du, au, min, onChoisir }: { du: string; au: string; min: string; onChoisir: (j: string) => void }) {
  const [mois, setMois] = useState(du.slice(0, 7));
  const [y, m] = mois.split("-").map(Number);
  const premier = `${mois}-01`;
  const decalage = (new Date(Date.UTC(y, m - 1, 1)).getUTCDay() + 6) % 7;
  const nb = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const changer = (n: number) => setMois(new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7));
  return (
    <div className="es-cal">
      <div className="tete">
        <b>{MOIS[m - 1]} {y}</b>
        <span><button type="button" aria-label="Mois précédent" disabled={premier <= min} onClick={() => changer(-1)}>‹</button><button type="button" aria-label="Mois suivant" onClick={() => changer(1)}>›</button></span>
      </div>
      <div className="grille">
        {["L", "M", "M", "J", "V", "S", "D"].map((l, i) => <em key={i}>{l}</em>)}
        {Array.from({ length: decalage }, (_, i) => <span key={`v${i}`} />)}
        {Array.from({ length: nb }, (_, i) => {
          const j = addDays(premier, i);
          const dedans = j >= du && j <= au;
          const bord = j === du || j === au;
          const cls = du === au ? "" : j === du ? "debut" : j === au ? "fin" : dedans ? "milieu" : "";
          return (
            <span key={j} className={cls}>
              <button type="button" disabled={j < min} aria-pressed={dedans} data-bord={bord && dedans ? "" : undefined} onClick={() => onChoisir(j)}>{i + 1}</button>
            </span>
          );
        })}
      </div>
    </div>
  );
}

/* ---------- Prestations ---------- */
function prixEnCentimes(s: string): number | null | typeof NaN {
  const t = s.trim().replace(",", ".").replace("€", "").trim();
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}

function Prestations({ retour }: { retour: string }) {
  const { ctx, api, setCtx } = useEspace();
  const { enregistrer, pied } = useAuto();
  const [saisie, setSaisie] = useState<Record<string, { title: string; prix: string }>>(
    () => Object.fromEntries(ctx.prestations.map((p) => [p.id, { title: p.title, prix: p.price_cents == null ? "" : String(p.price_cents / 100).replace(".", ",") }])));
  const [toutes, setToutes] = useState<string[]>([]);
  const maj = (id: string, p: Partial<Prestation>) => enregistrer(async () => {
    await api.majPrestation(id, p);
    setCtx((c) => ({ ...c, prestations: c.prestations.map((x) => x.id === id ? { ...x, ...p } : x) }));
  });
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Vos prestations." intro="Touchez un nom pour le modifier, puis la durée et le prix." retour={retour} />
      {ctx.prestations.map((p) => (
        <div key={p.id} className="gp-presta" data-actif={p.active ? "true" : "false"}>
          <div className="haut">
            <label className="nom">
              <input aria-label="Nom de la prestation" value={saisie[p.id]?.title ?? p.title} maxLength={80}
                onChange={(e) => setSaisie((s) => ({ ...s, [p.id]: { ...s[p.id], title: e.target.value } }))}
                onBlur={(e) => { const t = e.target.value.trim(); if (t && t !== p.title) maj(p.id, { title: t }); }} />
              <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
            </label>
            <label className="prix">
              <input aria-label={`Prix de ${p.title} en euros`} inputMode="decimal" placeholder="—" size={3} value={saisie[p.id]?.prix ?? ""}
                onChange={(e) => setSaisie((s) => ({ ...s, [p.id]: { ...s[p.id], prix: e.target.value.replace(/[^0-9,.]/g, "") } }))}
                onBlur={(e) => { const c = prixEnCentimes(e.target.value); if (!Number.isNaN(c) && c !== p.price_cents) maj(p.id, { price_cents: c }); }} />
              <span aria-hidden="true">€</span>
            </label>
            <button type="button" className={p.active ? "coche-noire" : "rond-vide"} aria-pressed={p.active}
              aria-label={p.active ? `Ne plus proposer ${p.title}` : `Proposer ${p.title}`} onClick={() => maj(p.id, { active: !p.active })}>
              {p.active ? <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg> : null}
            </button>
          </div>
          <div className="durees" role="group" aria-label={`Durée de ${p.title}`}>
            {DUREES.filter((d) => toutes.includes(p.id) || [20, 30, 45, 60].includes(d) || d === p.duration_min).map((d) => (
              <button key={d} type="button" aria-pressed={p.duration_min === d} onClick={() => maj(p.id, { duration_min: d })}>{libelleDuree(d)}</button>
            ))}
            {!toutes.includes(p.id) ? <button type="button" aria-label="Autres durées" onClick={() => setToutes([...toutes, p.id])}>…</button> : null}
          </div>
        </div>
      ))}
      <button type="button" className="gp-ajout" onClick={() => enregistrer(async () => {
        const n = await api.ajouterPrestation({ title: "Nouvelle prestation", duration_min: 30, price_cents: null, position: ctx.prestations.length });
        setSaisie((s) => ({ ...s, [n.id]: { title: n.title, prix: "" } }));
        setCtx((c) => ({ ...c, prestations: [...c.prestations, n] }));
      })}>+ Ajouter une prestation</button>
      {pied}
    </div>
  );
}

/* ---------- Équipe ---------- */
function Equipe({ retour }: { retour: string }) {
  const { ctx, api, setCtx, lien } = useEspace();
  const { enregistrer, pied } = useAuto();
  const [emails, setEmails] = useState<Record<string, string>>(() => Object.fromEntries(ctx.membres.map((m) => [m.id, m.email ?? ""])));
  const [nouveau, setNouveau] = useState<{ prenom: string; email: string } | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [lienManuel, setLienManuel] = useState<{ prenom: string; lien: string } | null>(null);
  const [erreur, setErreur] = useState("");
  const owner = ctx.membres.find((m) => m.role === "owner");
  const n = ctx.membres.length;

  const etat = (m: Membre): [string, string] => m.role === "owner" ? ["Connecté · gérant", "vert"]
    : m.invite_status === "accepted" ? ["A rejoint l'équipe", "vert"] : m.invite_status === "sent" ? ["Invitation envoyée", "orange"] : ["Pas encore invité", "gris"];

  async function inviter(m: Membre) {
    setErreur("");
    const email = (emails[m.id] ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErreur(`Indiquez l'e-mail de ${m.first_name} pour l'inviter.`);
    await enregistrer(async () => {
      const r = await api.inviter(m.id, email);
      setCtx((c) => ({ ...c, membres: c.membres.map((x) => x.id === m.id ? { ...x, email, invite_status: "sent" } : x) }));
      if (!r.envoye && r.lien) setLienManuel({ prenom: m.first_name, lien: r.lien });
    });
  }

  async function ajouter() {
    if (!nouveau?.prenom.trim()) return setErreur("Indiquez le prénom.");
    if (n + 1 === 4 && !confirmer) return setConfirmer(true);
    setConfirmer(false); setErreur("");
    await enregistrer(async () => {
      const m = await api.ajouterMembre(nouveau.prenom.trim(), nouveau.email.trim());
      setEmails((e) => ({ ...e, [m.id]: m.email ?? "" }));
      setCtx((c) => ({ ...c, membres: [...c.membres, m] }));
      setNouveau(null);
    });
  }

  return (
    <div className="pile colonne-reglage">
      <Entete titre="Votre équipe." retour={retour}
        intro={<>Chacun a son agenda et ses horaires. Invitez vos barbiers par e-mail : ils se connectent sans mot de passe et ne voient que leurs rendez-vous. Jusqu&apos;à 3 barbiers : 19,99 € / mois ; dès le 4<sup>e</sup> : 29,99 € / mois.</>} />
      <div className="es-equipe">
        {ctx.membres.map((m) => {
          const [txt, couleur] = etat(m);
          return (
            <div key={m.id} className="es-membre">
              <div className="haut">
                <span className="avatar" aria-hidden="true">{m.first_name[0]}</span>
                <span className="txt"><strong>{m.first_name}{m.id === ctx.moi.id ? " (moi)" : ""}</strong><small><i className={couleur} aria-hidden="true" />{txt}{!m.bookable ? " · ne prend pas de clients" : ""}</small></span>
                <a className="es-horaires" href={lien(`reglages/equipe/${m.id}`)}>{HORLOGE}Horaires</a>
              </div>
              <div className="bas">
                <label className="es-mail">
                  {ENVELOPPE}
                  <input type="email" aria-label={`E-mail de ${m.first_name}`} placeholder="E-mail" value={emails[m.id] ?? ""}
                    onChange={(e) => setEmails((x) => ({ ...x, [m.id]: e.target.value }))} disabled={m.role === "owner" || m.invite_status === "accepted"} />
                </label>
                {m.role === "owner" ? <span className="es-etiquette">Vous</span>
                  : m.invite_status === "accepted" ? <span className="es-etiquette">Actif</span>
                  : <button type="button" className={m.invite_status === "sent" ? "es-pil" : "es-pil noir"} onClick={() => inviter(m)}>{m.invite_status === "sent" ? "Renvoyer l'invitation" : "Inviter"}</button>}
              </div>
            </div>
          );
        })}
        {nouveau ? (
          <div className="es-membre">
            <input className="es-prenom" aria-label="Prénom" placeholder="Prénom" value={nouveau.prenom} autoFocus maxLength={60} onChange={(e) => setNouveau({ ...nouveau, prenom: e.target.value })} />
            <label className="es-mail">
              {ENVELOPPE}
              <input type="email" aria-label="E-mail (pour l'inviter)" placeholder="E-mail (pour l'inviter)" value={nouveau.email} onChange={(e) => setNouveau({ ...nouveau, email: e.target.value })} />
            </label>
            <div className="rang"><button type="button" className="es-pil noir" onClick={ajouter}>Ajouter</button><button type="button" className="es-pil sans" onClick={() => setNouveau(null)}>Annuler</button></div>
          </div>
        ) : <button type="button" className="gp-ajout" onClick={() => setNouveau({ prenom: "", email: "" })}>+ Ajouter un barbier</button>}
      </div>
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : pied}

      {confirmer ? (
        <div className="cl-voile" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmer(false); }}>
          <div className="cl-feuille" role="dialog" aria-modal="true" aria-label="Passer à l'offre Équipe ?">
            <span className="poignee" aria-hidden="true" />
            <TitreDegressif texte={"Passer à l'offre Équipe\u00a0?"} as="h2" className="cl-titre petit" />
            <p className="cl-texte">Avec {nouveau?.prenom || "ce barbier"}, votre équipe compte <b>4 barbiers</b>. Votre abonnement passe à l&apos;offre Équipe, au prorata dès aujourd&apos;hui.</p>
            <div className="es-offres">
              <span><small>Aujourd&apos;hui</small><s>Salon · 19,99 €</s></span>
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span className="droite"><small>Avec {nouveau?.prenom || "lui"}</small><b>Équipe · <em>29,99 €</em> / mois</b></span>
            </div>
            <p className="es-note">Vous repassez à 19,99 € si l&apos;équipe revient à 3 barbiers.</p>
            <div className="double-pilule seul"><Bouton bloc onClick={ajouter}>Ajouter {nouveau?.prenom} et passer à 29,99 €</Bouton></div>
            <button type="button" className="cl-lien simple" onClick={() => setConfirmer(false)}>Annuler</button>
          </div>
        </div>
      ) : null}

      <Fenetre ouverte={!!lienManuel} onFermer={() => setLienManuel(null)} titre="Invitation prête">
        <p className="texte" style={{ margin: 0 }}>L&apos;e-mail n&apos;a pas pu partir pour le moment. Envoyez ce lien à {lienManuel?.prenom} par SMS ou WhatsApp : il est valable 7 jours.</p>
        <div className="lien-page"><span>{lienManuel?.lien}</span><button className="mini" onClick={() => navigator.clipboard.writeText(lienManuel?.lien ?? "")}>Copier</button></div>
        <a className="btn bloc" href={`https://wa.me/?text=${encodeURIComponent(`${owner?.first_name ?? ""} t'invite sur l'agenda de ${ctx.salon.name} : ${lienManuel?.lien ?? ""}`)}`} target="_blank" rel="noreferrer">Envoyer par WhatsApp</a>
      </Fenetre>
    </div>
  );
}
const HORLOGE = <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const ENVELOPPE = <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}><path d="M3.5 6.5h17v11h-17zM3.5 7l8.5 6.5L20.5 7" fill="none" stroke="#5F6064" strokeWidth="1.7" strokeLinejoin="round" /></svg>;

/* ---------- Infos et photos ---------- */
async function reduire(f: File): Promise<Blob> {
  const img = await createImageBitmap(f);
  const k = Math.min(1, 1600 / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r, x) => c.toBlob((b) => (b ? r(b) : x(new Error("photo"))), "image/jpeg", 0.85));
}

function Infos({ retour }: { retour: string }) {
  const { ctx, api, setCtx } = useEspace();
  const { enregistrer, pied } = useAuto();
  const [v, setV] = useState({ name: ctx.salon.name, adresse: [ctx.salon.address, [ctx.salon.postal_code, ctx.salon.city].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    phone: (ctx.salon.phone ?? "").replace(/^0(\d{9})$/, (_, r: string) => "0" + r.replace(/(\d)(\d\d)(\d\d)(\d\d)(\d\d)/, "$1 $2 $3 $4 $5")), instagram: ctx.salon.socials.instagram ?? "", google_review_url: ctx.salon.google_review_url ?? "" });
  const [envoi, setEnvoi] = useState(false);
  const photos = ctx.salon.photos;
  const majSalon = (p: Partial<Salon>) => enregistrer(async () => { await api.majSalon(p); setCtx((c) => ({ ...c, salon: { ...c.salon, ...p } })); });
  const champ = (cle: keyof typeof v, label: string, extra: Record<string, unknown> = {}) => (
    <Champ label={label} value={v[cle]} onChange={(e) => setV({ ...v, [cle]: e.target.value })} {...extra}
      onBlur={() => {
        if (cle === "instagram") return majSalon({ socials: { ...ctx.salon.socials, instagram: v.instagram.trim().replace(/^@/, "") } });
        if (cle === "google_review_url") return majSalon({ google_review_url: v.google_review_url.trim() || null });
        if (cle === "name" && v.name.trim().length < 2) return;
        if (cle === "adresse") {
          const m = v.adresse.trim().match(/^(.*?)[,\s]+(\d{5})\s*(.*)$/);
          const p = m ? { address: m[1].trim(), postal_code: m[2], city: m[3].trim() } : { address: v.adresse.trim() };
          if (p.address !== ctx.salon.address || (m && (p.postal_code !== ctx.salon.postal_code || p.city !== ctx.salon.city))) majSalon(p);
          return;
        }
        if (cle === "phone" ? v.phone.replace(/[^0-9+]/g, "") !== (ctx.salon.phone ?? "") : v[cle] !== (ctx.salon[cle as keyof Salon] ?? "")) majSalon({ [cle]: cle === "phone" ? v.phone.replace(/[^0-9+]/g, "") : v[cle].trim() } as Partial<Salon>);
      }} />
  );
  async function ajouterPhotos(files: FileList | null) {
    if (!files?.length) return;
    setEnvoi(true);
    await enregistrer(async () => {
      const urls: string[] = [];
      for (const f of Array.from(files).slice(0, 8 - photos.length)) urls.push(await api.envoyerPhoto(await reduire(f)));
      const p = [...photos, ...urls];
      await api.majSalon({ photos: p });
      setCtx((c) => ({ ...c, salon: { ...c.salon, photos: p } }));
    });
    setEnvoi(false);
  }
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Infos et photos." retour={retour} />
      <div className="es-photos">
        {photos.map((p, i) => (
          <div key={p} className="photo">
            <img src={p} alt={`Photo ${i + 1}`} />
            <button type="button" className="suppr" aria-label={`Retirer la photo ${i + 1}`} onClick={() => majSalon({ photos: photos.filter((x) => x !== p) })}>×</button>
          </div>
        ))}
        {photos.length === 0 ? <p className="es-note" style={{ gridColumn: "1 / -1" }}>Ajoutez des photos du salon et de vos coupes : elles s&apos;affichent en haut de votre page.</p> : null}
      </div>
      <div className="es-photos-pied">
        <span>{photos.length} photo{photos.length > 1 ? "s" : ""} sur 8</span>
        {photos.length < 8 ? (
          <label>
            {envoi ? "Envoi…" : "Ajouter des photos"}
            <input type="file" accept="image/*" multiple className="sr" onChange={(e) => ajouterPhotos(e.target.files)} disabled={envoi} />
          </label>
        ) : null}
      </div>
      {champ("name", "Nom", { maxLength: 80 })}
      {champ("adresse", "Adresse", { placeholder: "8 rue Mercière, 69002 Lyon" })}
      {champ("phone", "Téléphone", { type: "tel", inputMode: "tel" })}
      {champ("instagram", "Instagram", { placeholder: "nom du compte" })}
      {champ("google_review_url", "Lien vers vos avis Google", { placeholder: "https://g.page/r/…", type: "url" })}
      {pied}
    </div>
  );
}

/* ---------- Alertes ---------- */
function Alertes({ retour }: { retour: string }) {
  const { ctx, api, setCtx } = useEspace();
  const { enregistrer, pied } = useAuto();
  const alertes = { email: true, ...(ctx.salon.options.alerts ?? {}) };
  const maj = (p: Partial<typeof alertes>) => enregistrer(async () => {
    const options = { ...ctx.salon.options, alerts: { ...alertes, ...p } };
    await api.majSalon({ options });
    setCtx((c) => ({ ...c, salon: { ...c.salon, options } }));
  });
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Vos alertes." intro="À chaque nouveau rendez-vous ou annulation." retour={retour} />
      <label className="gp-ligne">
        <span className="texte"><strong>Par e-mail</strong><span>Un récapitulatif à chaque réservation</span></span>
        <span className="bascule"><input type="checkbox" role="switch" checked={alertes.email !== false} onChange={(e) => maj({ email: e.target.checked })} /><span className="piste" aria-hidden="true" /></span>
      </label>
      {pied}
    </div>
  );
}

/* ---------- Règles de réservation ---------- */
function Regles({ retour }: { retour: string }) {
  const { ctx, api, setCtx } = useEspace();
  const { enregistrer, pied } = useAuto();
  const maj = (p: Partial<Salon>) => enregistrer(async () => { await api.majSalon(p); setCtx((c) => ({ ...c, salon: { ...c.salon, ...p } })); });
  const groupe = (titre: string, cle: "min_notice_minutes" | "booking_days" | "cancel_notice_minutes", options: [number, string][]) => (
    <div className="pile serree">
      <span className="titre-s">{titre}</span>
      <div className="puces" role="group" aria-label={titre}>
        {options.map(([val, l]) => <button key={val} className="puce" aria-pressed={ctx.salon[cle] === val} onClick={() => maj({ [cle]: val })}>{l}</button>)}
      </div>
    </div>
  );
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Règles de réservation." retour={retour} />
      {groupe("Délai minimum avant un rendez-vous", "min_notice_minutes", [[0, "Aucun"], [30, "30 min"], [60, "1 h"], [120, "2 h"], [1440, "La veille"]])}
      {groupe("Réservation possible jusqu'à", "booking_days", [[7, "1 semaine"], [14, "2 semaines"], [30, "1 mois"], [60, "2 mois"], [90, "3 mois"]])}
      {groupe("Le client peut annuler ou déplacer jusqu'à", "cancel_notice_minutes", [[60, "1 h avant"], [120, "2 h avant"], [1440, "24 h avant"], [2880, "48 h avant"]])}
      {pied}
    </div>
  );
}

/* ---------- Abonnement ---------- */
function Abonnement({ retour }: { retour: string }) {
  const { ctx, demo } = useEspace();
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const equipe = ctx.membres.filter((m) => m.bookable).length >= 4;
  const a = ctx.abonnement;
  const etat = a?.etat ?? "ferme";
  const libelle = a?.status === "offert" ? "Offert" : etat === "ok" ? "Actif" : etat === "relance" || a?.status === "past_due" || a?.status === "unpaid" ? "Paiement en échec" : "À activer";
  async function ouvrir(chemin: "portail" | "checkout") {
    if (demo) return setErreur("Démo : le paiement s'ouvre sur le vrai espace.");
    setOccupe(true); setErreur("");
    const r = await fetch(`/api/abonnement/${chemin}`, { method: "POST" }).then((x) => x.json()).catch(() => null);
    if (r?.url) { window.location.href = r.url; return; }
    setOccupe(false);
    setErreur(r?.dejaPaye ? "Votre abonnement est déjà actif." : "Le paiement n'est pas encore disponible. Réessayez plus tard.");
  }
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Abonnement." retour={retour} />
      <div className="es-noire es-abo">
        <div className="haut"><span>Abonnement</span><span className={etat === "ok" ? "es-actif" : "es-actif off"}>{libelle}</span></div>
        <div className="prix"><b>{equipe ? "29,99 €" : "19,99 €"}</b><span> / mois</span></div>
        <small>Offre {equipe ? "Équipe · dès 4 barbiers" : "Salon · 1 à 3 barbiers"}{a?.current_period_end && etat === "ok" ? ` · prochain prélèvement le ${jourCourtIso(a.current_period_end)}` : ""}</small>
      </div>
      {etat === "relance" ? <p className="message erreur" style={{ margin: 0 }}>Le dernier paiement n&apos;est pas passé. Mettez à jour votre carte : sans paiement, la réservation en ligne se ferme 7 jours après l&apos;échec.</p> : null}
      {etat === "ferme" && a?.status !== "none" ? <p className="message erreur" style={{ margin: 0 }}>Réservation en ligne fermée faute de paiement. Votre agenda reste accessible. Mettez à jour votre carte pour rouvrir.</p> : null}
      <div className="es-info"><span>{equipe ? <>Votre équipe compte 4 barbiers ou plus : <b>offre Équipe</b>. Vous repassez à 19,99 € si elle revient à 3.</> : <>Dès le 4<sup>e</sup> barbier, vous passez à l&apos;<b>offre Équipe</b>. Le changement est automatique.</>}</span><em>{equipe ? "19,99 € / mois" : "29,99 € / mois"}</em></div>
      {a?.status === "offert" ? <p className="es-note">Abonnement offert : rien à payer.</p> : a?.status === "none" || a?.status === "canceled" ? (
        <div className="double-pilule seul"><Bouton bloc disabled={occupe} onClick={() => ouvrir("checkout")}>{occupe ? "Ouverture…" : "Activer l'abonnement"}</Bouton></div>
      ) : (
        <>
          <button type="button" className="es-carte-bancaire" disabled={occupe} onClick={() => ouvrir("portail")}>
            <span className="cb" aria-hidden="true">CB</span><span className="txt">Carte bancaire</span><u>{occupe ? "Ouverture…" : "Modifier"}</u>
          </button>
          <p className="es-groupe">Factures</p>
          <button type="button" className="es-carte-bancaire" disabled={occupe} onClick={() => ouvrir("portail")}>
            <span className="txt">Voir et télécharger mes factures</span><u>PDF</u>
          </button>
          <button type="button" className="es-resilier" disabled={occupe} onClick={() => ouvrir("portail")}>Résilier l&apos;abonnement</button>
        </>
      )}
      {erreur ? <p className="message" role="status" style={{ margin: 0 }}>{erreur}</p> : null}
      <p className="es-note">Paiement sécurisé par Stripe. TVA non applicable, art. 293 B du CGI.</p>
    </div>
  );
}

/* ---------- Profil (barbier) ---------- */
function Profil({ retour }: { retour: string }) {
  const { ctx } = useEspace();
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Mon profil." retour={retour} />
      <dl className="recap" style={{ margin: 0 }}>
        <div><dt>Prénom</dt><dd>{ctx.moi.first_name}</dd></div>
        <div><dt>E-mail</dt><dd>{ctx.moi.email}</dd></div>
        <div><dt>Salon</dt><dd>{ctx.salon.name}</dd></div>
      </dl>
      <p className="legende" style={{ margin: 0 }}>Pour changer votre prénom affiché aux clients, demandez à {ctx.membres.find((m) => m.role === "owner")?.first_name ?? "votre gérant"}.</p>
    </div>
  );
}

