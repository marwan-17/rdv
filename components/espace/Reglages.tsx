"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { SelecteurLangue } from "@/components/i18n/Langue";
import { MAX_PHOTOS, reduirePhoto } from "@/lib/photos";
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
import { t, locale } from "@/lib/i18n";
import { fmtPrice } from "@/lib/time";
import { EditeurSemaine, lignesDepuisSemaine } from "./EditeurSemaine";
import { SupprimerCompte } from "@/components/compte/SupprimerCompte";
import { NotifsTelephone } from "./PushAppli";

export const SECTIONS = ["horaires", "fermetures", "prestations", "equipe", "infos", "alertes", "regles", "abonnement", "profil", "mes-horaires", "absences", "compte"] as const;
export type Section = (typeof SECTIONS)[number];

/* ---------- Enregistrement automatique ---------- */
function useAuto() {
  const [etat, setEtat] = useState<"" | "en-cours" | "ok" | string>("");
  const enregistrer = useCallback(async (f: () => Promise<void>) => {
    setEtat("en-cours");
    try { await f(); setEtat("ok"); } catch (e) { setEtat(messageErreur(e)); }
  }, []);
  const texte = etat === "en-cours" ? t("Enregistrement…") : etat === "ok" || etat === "" ? t("Enregistré automatiquement") : etat;
  const erreur = etat && etat !== "ok" && etat !== "en-cours";
  return { enregistrer, pied: <p className={erreur ? "message erreur" : "es-auto"} role="status">{!erreur ? <svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.2l2.8 2.8 6.2-6.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}{texte}</p> };
}

function Entete({ titre, intro, retour }: { titre: string; intro?: ReactNode; retour: string }) {
  return (
    <div className="es-sous-entete">
      <Retour href={retour} label={t("Réglages")} />
      <TitreDegressif texte={t(titre)} className="es-titre" />
      {intro ? <p className="es-intro">{typeof intro === "string" ? t(intro) : intro}</p> : null}
    </div>
  );
}

/* ---------- Liste des réglages ---------- */
export function Reglages({ section, sousSection }: { section: Section | null; sousSection?: string }) {
  const { ctx, lien, appli } = useEspace();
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
      case "abonnement": return appli ? <AbonnementAppli {...props} /> : <Abonnement {...props} />;
      case "compte": return <MonCompte {...props} />;
      case "profil": return <Profil {...props} />;
    }
  })();
  const actif = lien(`reglages/${ouverte}`);
  const n = ctx.membres.length;
  const ouvre = (ctx.salon.options.hours ?? []).map((h) => h.weekday);
  const jours = ORDRE_JOURS.filter((j) => ouvre.includes(j));
  const resumeJours = jours.length ? `${JOURS[jours[0]].slice(0, 3)}. – ${JOURS[jours[jours.length - 1]].slice(0, 3)}.` : "";
  const membresLabel = metier(ctx.salon.trade).membres;
  const membreLabel = metier(ctx.salon.trade).membre;
  const alertes = [ctx.salon.options.alerts?.push ? t("téléphone") : "", ctx.salon.options.alerts?.email === false ? "" : t("e-mail")].filter(Boolean).join(", ") || t("aucune");
  return (
    <div className={`es-reglages-cadre${section ? " avec-section" : ""}`}>
    <div className="es-reglages">
      <div className="es-entete">
        <div className="textes">
          <span className="date">{ctx.salon.name}</span>
          <TitreDegressif texte={t("Réglages")} className="es-titre" />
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
            <Item actif={actif} href={lien("clients")} titre="Fichier clients" />
          </Groupe>
          <Groupe titre="Compte">
            <Item actif={actif} href={lien("reglages/alertes")} titre="Alertes" detail={alertes} />
            {!appli ? <Item actif={actif} href={lien("reglages/abonnement")} titre="Abonnement" detail={`${fmtPrice(n >= 4 ? 2999 : 1999)} ${t("/ mois")}`} /> : null}
            <Item actif={actif} href={lien("reglages/compte")} titre="Mon compte" />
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
            <Item actif={actif} href={lien("reglages/compte")} titre="Mon compte" />
            <Deconnexion />
          </Groupe>
          <p className="es-info gris es-verrou"><svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="9" rx="2" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg><span>{t("Horaires du salon, prestations, équipe et abonnement sont gérés par {nom}.", { nom: ctx.membres.find((m) => m.role === "owner")?.first_name ?? t("le gérant") })}</span></p>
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
      <span className="es-groupe">{t(titre)}</span>
      <div className="es-liste menu">{children}</div>
    </>
  );
}
const CHEVRON = <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}><path d="M9 6l6 6-6 6" fill="none" stroke="#5F6064" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
function Item({ href, titre, detail, actif }: { href: string; titre: string; detail?: string; actif?: string }) {
  return <a href={href} aria-current={actif === href ? "page" : undefined}><span className="t">{t(titre)}</span>{detail ? <span className="d">{detail}</span> : null}{CHEVRON}</a>;
}
function Deconnexion() {
  return <form action="/auth/deconnexion" method="post"><button><span className="t">{t("Se déconnecter")}</span>{CHEVRON}</button></form>;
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
      <Entete titre="Vos horaires." intro="Touchez une heure pour la changer. Les barbiers aux horaires personnalisés ne changent pas." retour={retour} />
      {s ? <EditeurSemaine semaine={s} onChange={changer} onErreur={setErreur} /> : <p className="legende">{t("Chargement…")}</p>}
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
  if (!m) return <p className="message">{t("Membre introuvable.")}</p>;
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
  const fermes = s ? ORDRE_JOURS.filter((j) => !s[j].length).map((j) => JOURS[j]) : [];
  return (
    <div className="pile colonne-reglage">
      <div className="es-sous-entete">
        <Retour href={retour} label={ctx.gerant ? t("Équipe") : t("Réglages")} />
        <div className="es-titre-membre">
          <span className="avatar grand" aria-hidden="true">{m.first_name[0]}</span>
          <TitreDegressif texte={moi ? t("Mes horaires.") : t("Horaires de {nom}.", { nom: m.first_name })} className="es-titre" />
        </div>
      </div>
      <div className="es-seg" role="group" aria-label={t("Type d'horaires")}>
        <button type="button" aria-pressed={!perso} onClick={() => basculer(false)}>{t("Comme le salon")}</button>
        <button type="button" aria-pressed={perso} onClick={() => basculer(true)}>{t("Personnalisés")}</button>
      </div>
      {s ? (perso ? <EditeurSemaine semaine={s} onChange={changer} onErreur={setErreur} /> : (
        <div className="semaine">
          {ORDRE_JOURS.map((j) => (
            <div key={j} className="semaine-jour">
              <div className="ligne">
                <span className="nom-jour">{JOURS[j]}</span>
                <span className={s[j].length ? "plages" : "plages repos"}>{s[j].length ? s[j].map((p) => <span key={p.starts}>{p.starts} – {p.ends}</span>) : t("Fermé")}</span>
              </div>
            </div>
          ))}
        </div>
      )) : <p className="legende">{t("Chargement…")}</p>}
      <p className="es-note">{fermes.length && !perso ? `${t("{jours} : salon fermé.", { jours: fermes.join(", ") })} ` : ""}{moi ? t("Vos clients ne voient que les créneaux où vous êtes là.") : t("Vos clients ne voient que les créneaux où {nom} est là.", { nom: m.first_name })}</p>
      {ctx.gerant ? (
        <label className="gp-ligne">
          <span className="texte"><strong>{t("Prend des clients")}</strong><span>{moi ? t("Vous apparaissez dans le choix du barbier") : t("{nom} apparaît dans le choix du barbier", { nom: m.first_name })}</span></span>
          <span className="bascule"><input type="checkbox" role="switch" checked={m.bookable} onChange={(e) => { const v = e.target.checked; enregistrer(async () => {
            await api.majMembre(m.id, { bookable: v });
            setCtx((c) => ({ ...c, membres: c.membres.map((x) => x.id === m.id ? { ...x, bookable: v } : x) }));
          }); }} /><span className="piste" aria-hidden="true" /></span>
        </label>
      ) : null}
      {ctx.gerant && m.role !== "owner" ? (
        <a className="cl-lien" href={retour} onClick={(e) => { e.preventDefault(); if (!confirm(t("Retirer {nom} de l'équipe ? Ses rendez-vous à venir restent dans l'agenda.", { nom: m.first_name }))) return; enregistrer(async () => {
          await api.retirerMembre(m.id);
          setCtx((c) => ({ ...c, membres: c.membres.filter((x) => x.id !== m.id) }));
          window.location.href = retour;
        }); }}>{t("Retirer {nom} de l'équipe", { nom: m.first_name })}</a>
      ) : null}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : pied}
    </div>
  );
}

/* ---------- Fermetures et absences ---------- */
function Fermetures({ retour }: { retour: string }) {
  const { ctx, api } = useEspace();
  const [liste, setListe] = useState<Absence[] | null>(null);
  const [ajout, setAjout] = useState(false);
  const charger = useCallback(() => { api.absences().then(setListe).catch(() => setListe([])); }, [api]);
  useEffect(() => { charger(); }, [charger]);
  const nom = (a: Absence) => a.member_id ? ctx.membres.find((m) => m.id === a.member_id)?.first_name ?? "—" : t("Tout le salon");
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
        intro={ctx.gerant ? "Ces jours-là, vos clients ne peuvent pas réserver." : t("Vos clients ne pourront plus réserver avec vous sur ces créneaux. {nom} les voit dans l'agenda.", { nom: ctx.membres.find((m) => m.role === "owner")?.first_name ?? t("Le gérant") })} />
      {liste === null ? <p className="legende">{t("Chargement…")}</p> : null}
      {liste?.length === 0 ? <p className="es-vide">{t("Aucune fermeture à venir.")}</p> : null}
      {liste?.map((a) => (
        <div key={a.id} className="es-fermeture">
          <span className="txt"><strong>{a.reason || (a.member_id ? t("{nom} absent", { nom: nom(a) }) : t("Fermé"))}</strong><span>{periode(a)}</span></span>
          <span className="pastille">{a.member_id ? nom(a) : t("Fermé")}</span>
          {ctx.gerant || a.member_id === ctx.moi.id ? (
            <button className="suppr" aria-label={t("Supprimer {nom}", { nom: a.reason || t("cette fermeture") })} onClick={async () => { await api.supprimerAbsence(a.id); charger(); }}>
              <svg width="12" height="12" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
            </button>
          ) : null}
        </div>
      ))}
      <button type="button" className="gp-ajout" onClick={() => setAjout(true)}>{ctx.gerant ? t("+ Ajouter une fermeture") : t("+ Bloquer une absence")}</button>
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
  const quiNom = qui === null ? t("Tout le salon") : ctx.membres.find((m) => m.id === qui)?.first_name ?? "";
  const duree = mode === "jours" ? (nbJours > 1 ? t("{n} jours", { n: nbJours }) : t("1 jour")) : `${de} – ${a}`;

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
    if (fin <= debut) return setErreur(t("La fin doit être après le début."));
    setOccupe(true); setErreur("");
    try {
      await api.ajouterAbsence({ member_id: qui, starts_at: debut.toISOString(), ends_at: fin.toISOString(), reason: motif.trim() });
      onAjout(); onFermer();
    } catch (e) { setErreur(messageErreur(e)); } finally { setOccupe(false); }
  }

  return (
    <div className="pile colonne-reglage es-ajout-fermeture">
      <div className="es-sous-entete">
        <Retour onClick={onFermer} label={t("Fermetures")} />
        <TitreDegressif texte={ctx.gerant ? t("Ajouter une fermeture.") : t("Bloquer une absence.")} className="es-titre" />
      </div>
      {ctx.gerant ? (
        <div className="es-puces" role="group" aria-label={t("Qui")}>
          <button type="button" aria-pressed={qui === null} onClick={() => setQui(null)}>{t("Tout le salon")}</button>
          {ctx.membres.map((m) => <button type="button" key={m.id} aria-pressed={qui === m.id} onClick={() => setQui(m.id)}>{m.first_name}</button>)}
        </div>
      ) : null}
      <div className="es-seg" role="group" aria-label={t("Durée")}>
        <button type="button" aria-pressed={mode === "jours"} onClick={() => setMode("jours")}>{t("Journées entières")}</button>
        <button type="button" aria-pressed={mode === "heures"} onClick={() => { setMode("heures"); setAu(du); setChoixFin(false); }}>{t("Quelques heures")}</button>
      </div>
      <MiniCalendrier du={du} au={mode === "jours" ? au : du} min={auj} onChoisir={toucher} />
      <div className="es-resume">
        <span>{mode === "jours" && du !== au ? t("Du {debut} au {fin}", { debut: jourCourtIso(parisToDate(du, "12:00")), fin: jourCourtIso(parisToDate(au, "12:00")) }) : t("Le {jour}", { jour: jourCourtIso(parisToDate(du, "12:00")) })}</span>
        <b>{mode === "jours" ? duree : ""}</b>
      </div>
      {mode === "heures" ? (
        <div className="es-heures">
          <label>{t("De")}<input type="time" value={de} step={300} onChange={(e) => setDe(e.target.value)} /></label>
          <label>{t("À")}<input type="time" value={a} step={300} onChange={(e) => setA(e.target.value)} /></label>
        </div>
      ) : null}
      <label className="es-motif">
        <span>{t("Motif")}</span>
        <input value={motif} maxLength={80} onChange={(e) => setMotif(e.target.value)} placeholder={ctx.gerant ? t("Noël, congés…") : t("Formation…")} />
        <small>{t("facultatif")}</small>
      </label>
      {deja ? <p className="es-info gris">{t(deja > 1 ? "{n} rendez-vous sont déjà pris sur cette période." : "{n} rendez-vous est déjà pris sur cette période.", { n: deja })} {t("Ils restent dans l'agenda : prévenez les clients depuis leur fiche.")}</p> : null}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <div className="es-pilule-bas">
        <DoublePilule gauche={quiNom} droite={duree}>
          <Bouton bloc disabled={occupe} onClick={ajouter}>{occupe ? t("Ajout…") : ctx.gerant ? t("Ajouter la fermeture") : t("Bloquer l'absence")}</Bouton>
        </DoublePilule>
      </div>
    </div>
  );
}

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
        <b>{moisLong(y, m)}</b>
        <span><button type="button" aria-label={t("Mois précédent")} disabled={premier <= min} onClick={() => changer(-1)}>‹</button><button type="button" aria-label={t("Mois suivant")} onClick={() => changer(1)}>›</button></span>
      </div>
      <div className="grille">
        {initialesJours().map((l, i) => <em key={i}>{l}</em>)}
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
  const v = s.trim().replace(",", ".").replace("€", "").trim();
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}

function Prestations({ retour }: { retour: string }) {
  const { ctx, api, setCtx } = useEspace();
  const { enregistrer, pied } = useAuto();
  const [saisie, setSaisie] = useState<Record<string, { title: string; prix: string }>>(
    () => Object.fromEntries(ctx.prestations.map((p) => [p.id, { title: p.title, prix: p.price_cents == null ? "" : String(p.price_cents / 100).replace(".", ",") }])));
  const [toutes, setToutes] = useState<string[]>([]);
  const [erreurQui, setErreurQui] = useState("");
  // Qui réalise chaque prestation : seulement utile à partir de 2 personnes qui prennent des clients.
  const preneurs = ctx.membres.filter((m) => m.bookable);
  const fait = (p: Prestation, id: string) => !p.membres?.length || p.membres.includes(id);
  const basculerMembre = (p: Prestation, id: string) => {
    const actuels = preneurs.filter((m) => fait(p, m.id)).map((m) => m.id);
    const suivants = actuels.includes(id) ? actuels.filter((x) => x !== id) : [...actuels, id];
    if (!suivants.length) return setErreurQui(t("Au moins une personne doit réaliser « {nom} ».", { nom: p.title }));
    setErreurQui("");
    enregistrer(async () => {
      await api.membresPrestation(p.id, suivants);
      setCtx((c) => ({ ...c, prestations: c.prestations.map((x) => x.id === p.id ? { ...x, membres: suivants } : x) }));
    });
  };
  const maj = (id: string, p: Partial<Prestation>) => enregistrer(async () => {
    await api.majPrestation(id, p);
    setCtx((c) => ({ ...c, prestations: c.prestations.map((x) => x.id === id ? { ...x, ...p } : x) }));
  });
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Vos prestations." intro={preneurs.length > 1 ? "Touchez un nom pour le modifier, puis la durée et le prix. Cochez qui réalise chaque prestation." : "Touchez un nom pour le modifier, puis la durée et le prix."} retour={retour} />
      {ctx.prestations.map((p) => (
        <div key={p.id} className="gp-presta" data-actif={p.active ? "true" : "false"}>
          <div className="haut">
            <label className="nom">
              <input aria-label={t("Nom de la prestation")} value={saisie[p.id]?.title ?? p.title} maxLength={80}
                onChange={(e) => setSaisie((s) => ({ ...s, [p.id]: { ...s[p.id], title: e.target.value } }))}
                onBlur={(e) => { const v = e.target.value.trim(); if (v && v !== p.title) maj(p.id, { title: v }); }} />
              <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
            </label>
            <label className="prix">
              <input aria-label={t("Prix de {nom} en euros", { nom: p.title })} inputMode="decimal" placeholder="—" size={3} value={saisie[p.id]?.prix ?? ""}
                onChange={(e) => setSaisie((s) => ({ ...s, [p.id]: { ...s[p.id], prix: e.target.value.replace(/[^0-9,.]/g, "") } }))}
                onBlur={(e) => { const c = prixEnCentimes(e.target.value); if (!Number.isNaN(c) && c !== p.price_cents) maj(p.id, { price_cents: c }); }} />
              <span aria-hidden="true">€</span>
            </label>
            <button type="button" className={p.active ? "coche-noire" : "rond-vide"} aria-pressed={p.active}
              aria-label={p.active ? t("Ne plus proposer {nom}", { nom: p.title }) : t("Proposer {nom}", { nom: p.title })} onClick={() => maj(p.id, { active: !p.active })}>
              {p.active ? <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg> : null}
            </button>
          </div>
          <div className="durees" role="group" aria-label={t("Durée de {nom}", { nom: p.title })}>
            {DUREES.filter((d) => toutes.includes(p.id) || [20, 30, 45, 60].includes(d) || d === p.duration_min).map((d) => (
              <button key={d} type="button" aria-pressed={p.duration_min === d} onClick={() => maj(p.id, { duration_min: d })}>{libelleDuree(d)}</button>
            ))}
            {!toutes.includes(p.id) ? <button type="button" aria-label={t("Autres durées")} onClick={() => setToutes([...toutes, p.id])}>…</button> : null}
          </div>
          {preneurs.length > 1 ? (
            <div className="durees qui" role="group" aria-label={t("Qui réalise {nom}", { nom: p.title })}>
              <span className="libelle">{t("Qui la fait ?")}</span>
              {preneurs.map((m) => (
                <button key={m.id} type="button" aria-pressed={fait(p, m.id)} onClick={() => basculerMembre(p, m.id)}>{m.first_name}</button>
              ))}
            </div>
          ) : null}
        </div>
      ))}
      <button type="button" className="gp-ajout" onClick={() => enregistrer(async () => {
        const n = await api.ajouterPrestation({ title: t("Nouvelle prestation"), duration_min: 30, price_cents: null, position: ctx.prestations.length });
        setSaisie((s) => ({ ...s, [n.id]: { title: n.title, prix: "" } }));
        setCtx((c) => ({ ...c, prestations: [...c.prestations, n] }));
      })}>{t("+ Ajouter une prestation")}</button>
      {erreurQui ? <p className="message erreur" role="alert">{erreurQui}</p> : pied}
    </div>
  );
}

/* ---------- Équipe ---------- */
function Equipe({ retour }: { retour: string }) {
  const { ctx, api, setCtx, lien, appli } = useEspace();
  const { enregistrer, pied } = useAuto();
  const [emails, setEmails] = useState<Record<string, string>>(() => Object.fromEntries(ctx.membres.map((m) => [m.id, m.email ?? ""])));
  const [nouveau, setNouveau] = useState<{ prenom: string; email: string } | null>(null);
  const [confirmer, setConfirmer] = useState(false);
  const [lienManuel, setLienManuel] = useState<{ prenom: string; lien: string } | null>(null);
  const [erreur, setErreur] = useState("");
  const owner = ctx.membres.find((m) => m.role === "owner");
  const n = ctx.membres.length;

  const etat = (m: Membre): [string, string] => m.role === "owner" ? [t("Connecté · gérant"), "vert"]
    : m.invite_status === "accepted" ? [t("A rejoint l'équipe"), "vert"] : m.invite_status === "sent" ? [t("Invitation envoyée"), "orange"] : [t("Pas encore invité"), "gris"];

  async function inviter(m: Membre) {
    setErreur("");
    const email = (emails[m.id] ?? "").trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setErreur(t("Indiquez l'e-mail de {nom} pour l'inviter.", { nom: m.first_name }));
    await enregistrer(async () => {
      const r = await api.inviter(m.id, email);
      setCtx((c) => ({ ...c, membres: c.membres.map((x) => x.id === m.id ? { ...x, email, invite_status: "sent" } : x) }));
      if (!r.envoye && r.lien) setLienManuel({ prenom: m.first_name, lien: r.lien });
    });
  }

  async function ajouter() {
    if (!nouveau?.prenom.trim()) return setErreur(t("Indiquez le prénom."));
    if (n + 1 === 4 && appli) return setErreur(t("Pour passer à 4 personnes ou plus, ajoutez-la depuis go-rdv.app sur votre navigateur."));
    if (n + 1 === 4 && !confirmer) return setConfirmer(true);
    setConfirmer(false); setErreur("");
    await enregistrer(async () => {
      const m = await api.ajouterMembre(nouveau.prenom.trim(), nouveau.email.trim());
      setEmails((e) => ({ ...e, [m.id]: m.email ?? "" }));
      // Le serveur l'ajoute aux prestations qui ont déjà une liste de membres.
      setCtx((c) => ({ ...c, membres: [...c.membres, m], prestations: c.prestations.map((x) => x.membres?.length ? { ...x, membres: [...x.membres, m.id] } : x) }));
      setNouveau(null);
    });
  }

  return (
    <div className="pile colonne-reglage">
      <Entete titre="Votre équipe." retour={retour}
        intro={appli // pas de prix dans l'appli (règle Apple 3.1.1)
          ? t("Chacun a son agenda et ses horaires. Invitez vos barbiers par e-mail : ils se connectent sans mot de passe et ne voient que leurs rendez-vous.")
          : t("Chacun a son agenda et ses horaires. Invitez vos barbiers par e-mail : ils se connectent sans mot de passe et ne voient que leurs rendez-vous. Jusqu'à 3 barbiers : {p1} / mois ; dès le 4e : {p2} / mois.", { p1: fmtPrice(1999), p2: fmtPrice(2999) })} />
      <div className="es-equipe">
        {ctx.membres.map((m) => {
          const [txt, couleur] = etat(m);
          return (
            <div key={m.id} className="es-membre">
              <div className="haut">
                <span className="avatar" aria-hidden="true">{m.first_name[0]}</span>
                <span className="txt"><strong>{m.first_name}{m.id === ctx.moi.id ? ` ${t("(moi)")}` : ""}</strong><small><i className={couleur} aria-hidden="true" />{txt}{!m.bookable ? ` · ${t("ne prend pas de clients")}` : ""}</small></span>
                <a className="es-horaires" href={lien(`reglages/equipe/${m.id}`)}>{HORLOGE}{t("Horaires")}</a>
              </div>
              <div className="bas">
                <label className="es-mail">
                  {ENVELOPPE}
                  <input type="email" aria-label={t("E-mail de {nom}", { nom: m.first_name })} placeholder={t("E-mail")} value={emails[m.id] ?? ""}
                    onChange={(e) => setEmails((x) => ({ ...x, [m.id]: e.target.value }))} disabled={m.role === "owner" || m.invite_status === "accepted"} />
                </label>
                {m.role === "owner" ? <span className="es-etiquette">{t("Vous")}</span>
                  : m.invite_status === "accepted" ? <span className="es-etiquette">{t("Actif")}</span>
                  : <button type="button" className={m.invite_status === "sent" ? "es-pil" : "es-pil noir"} onClick={() => inviter(m)}>{m.invite_status === "sent" ? t("Renvoyer l'invitation") : t("Inviter")}</button>}
              </div>
            </div>
          );
        })}
        {nouveau ? (
          <div className="es-membre">
            <input className="es-prenom" aria-label={t("Prénom")} placeholder={t("Prénom")} value={nouveau.prenom} autoFocus maxLength={60} onChange={(e) => setNouveau({ ...nouveau, prenom: e.target.value })} />
            <label className="es-mail">
              {ENVELOPPE}
              <input type="email" aria-label={t("E-mail (pour l'inviter)")} placeholder={t("E-mail (pour l'inviter)")} value={nouveau.email} onChange={(e) => setNouveau({ ...nouveau, email: e.target.value })} />
            </label>
            <div className="rang"><button type="button" className="es-pil noir" onClick={ajouter}>{t("Ajouter")}</button><button type="button" className="es-pil sans" onClick={() => setNouveau(null)}>{t("Annuler")}</button></div>
          </div>
        ) : <button type="button" className="gp-ajout" onClick={() => setNouveau({ prenom: "", email: "" })}>{t("+ Ajouter un {membre}", { membre: metier(ctx.salon.trade).membre })}</button>}
      </div>
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : pied}

      {confirmer ? (
        <div className="cl-voile" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmer(false); }}>
          <div className="cl-feuille" role="dialog" aria-modal="true" aria-label={t("Passer à l'offre Équipe ?")}>
            <span className="poignee" aria-hidden="true" />
            <TitreDegressif texte={t("Passer à l'offre Équipe\u00a0?")} as="h2" className="cl-titre petit" />
            <p className="cl-texte">{t("Avec {nom}, votre équipe compte 4 barbiers. Votre abonnement passe à l'offre Équipe, au prorata dès aujourd'hui.", { nom: nouveau?.prenom || t("ce barbier") })}</p>
            <div className="es-offres">
              <span><small>{t("Aujourd'hui")}</small><s>{t("Salon")} · {fmtPrice(1999)}</s></span>
              <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}><path d="M5 12h14M13 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>
              <span className="droite"><small>{t("Avec {nom}", { nom: nouveau?.prenom || "…" })}</small><b>{t("Équipe")} · <em>{fmtPrice(2999)}</em> {t("/ mois")}</b></span>
            </div>
            <p className="es-note">{t("Vous repassez à {prix} si l'équipe revient à 3 barbiers.", { prix: fmtPrice(1999) })}</p>
            <div className="double-pilule seul"><Bouton bloc onClick={ajouter}>{t("Ajouter {nom} et passer à {prix}", { nom: nouveau?.prenom ?? "", prix: fmtPrice(2999) })}</Bouton></div>
            <button type="button" className="cl-lien simple" onClick={() => setConfirmer(false)}>{t("Annuler")}</button>
          </div>
        </div>
      ) : null}

      <Fenetre ouverte={!!lienManuel} onFermer={() => setLienManuel(null)} titre={t("Invitation prête")}>
        <p className="texte" style={{ margin: 0 }}>{t("L'e-mail n'a pas pu partir pour le moment. Envoyez ce lien à {nom} par SMS ou WhatsApp : il est valable 7 jours.", { nom: lienManuel?.prenom ?? "" })}</p>
        <div className="lien-page"><span>{lienManuel?.lien}</span><button className="mini" onClick={() => navigator.clipboard.writeText(lienManuel?.lien ?? "")}>{t("Copier")}</button></div>
        <a className="btn bloc" href={`https://wa.me/?text=${encodeURIComponent(t("{nom} t'invite sur l'agenda de {salon} : {lien}", { nom: owner?.first_name ?? "", salon: ctx.salon.name, lien: lienManuel?.lien ?? "" }))}`} target="_blank" rel="noreferrer">{t("Envoyer par WhatsApp")}</a>
      </Fenetre>
    </div>
  );
}
const HORLOGE = <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>;
const ENVELOPPE = <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}><path d="M3.5 6.5h17v11h-17zM3.5 7l8.5 6.5L20.5 7" fill="none" stroke="#5F6064" strokeWidth="1.7" strokeLinejoin="round" /></svg>;

/* ---------- Infos et photos ---------- */
const reduire = (f: File) => reduirePhoto(f);

function Infos({ retour }: { retour: string }) {
  const { ctx, api, setCtx } = useEspace();
  const { enregistrer, pied } = useAuto();
  const [v, setV] = useState({ name: ctx.salon.name, adresse: [ctx.salon.address, [ctx.salon.postal_code, ctx.salon.city].filter(Boolean).join(" ")].filter(Boolean).join(", "),
    phone: (ctx.salon.phone ?? "").replace(/^0(\d{9})$/, (_, r: string) => "0" + r.replace(/(\d)(\d\d)(\d\d)(\d\d)(\d\d)/, "$1 $2 $3 $4 $5")), instagram: ctx.salon.socials.instagram ?? "", tiktok: ctx.salon.socials.tiktok ?? "", facebook: ctx.salon.socials.facebook ?? "", whatsapp: ctx.salon.socials.whatsapp ?? "", google_review_url: ctx.salon.google_review_url ?? "" });
  const [envoi, setEnvoi] = useState(false);
  const photos = ctx.salon.photos;
  const majSalon = (p: Partial<Salon>) => enregistrer(async () => { await api.majSalon(p); setCtx((c) => ({ ...c, salon: { ...c.salon, ...p } })); });
  const champ = (cle: keyof typeof v, label: string, extra: Record<string, unknown> = {}) => (
    <Champ label={t(label)} value={v[cle]} onChange={(e) => setV({ ...v, [cle]: e.target.value })} {...extra}
      onBlur={() => {
        if (cle === "instagram" || cle === "tiktok" || cle === "facebook" || cle === "whatsapp") {
          const val = cle === "whatsapp" ? v.whatsapp.replace(/[^0-9+]/g, "") : v[cle].trim().replace(/^@/, "");
          if (val === (ctx.salon.socials[cle] ?? "")) return;
          const socials = { ...ctx.salon.socials, [cle]: val };
          if (!val) delete socials[cle];
          return majSalon({ socials });
        }
        if (cle === "google_review_url") return majSalon({ google_review_url: v.google_review_url.trim() || null });
        if (cle === "name" && v.name.trim().length < 2) return;
        if (cle === "adresse" && v.adresse.trim().length < 5) return; // obligatoires : on garde l'ancienne valeur
        if (cle === "phone" && v.phone.replace(/\D/g, "").length < 9) return;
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
      for (const f of Array.from(files).slice(0, MAX_PHOTOS - photos.length)) urls.push(await api.envoyerPhoto(await reduire(f)));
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
            <img src={p} alt={t("Photo {n}", { n: i + 1 })} />
            <button type="button" className="suppr" aria-label={t("Retirer la photo {n}", { n: i + 1 })} onClick={() => majSalon({ photos: photos.filter((x) => x !== p) })}>×</button>
          </div>
        ))}
        {photos.length === 0 ? <p className="es-note" style={{ gridColumn: "1 / -1" }}>{t("Ajoutez des photos du salon et de vos coupes : elles s'affichent en haut de votre page.")}</p> : null}
      </div>
      <div className="es-photos-pied">
        <span>{t("{n} photos sur {max}", { n: photos.length, max: MAX_PHOTOS })}</span>
        {photos.length < MAX_PHOTOS ? (
          <label>
            {envoi ? t("Envoi…") : t("Ajouter des photos")}
            <input type="file" accept="image/*" multiple className="sr" onChange={(e) => ajouterPhotos(e.target.files)} disabled={envoi} />
          </label>
        ) : null}
      </div>
      {champ("name", "Nom", { maxLength: 80 })}
      {champ("adresse", "Adresse", { placeholder: t("8 rue Mercière, 69002 Lyon") })}
      {champ("phone", "Téléphone", { type: "tel", inputMode: "tel" })}
      {champ("instagram", "Instagram", { placeholder: t("nom du compte") })}
      {champ("tiktok", "TikTok", { placeholder: t("nom du compte") })}
      {champ("facebook", "Facebook", { placeholder: t("nom de la page ou lien") })}
      {champ("whatsapp", "WhatsApp", { placeholder: t("numéro, si différent du téléphone"), type: "tel", inputMode: "tel" })}
      {champ("google_review_url", "Lien vers vos avis Google", { placeholder: "https://g.page/r/…", type: "url" })}
      {pied}
    </div>
  );
}

/* ---------- Alertes ---------- */
function Alertes({ retour }: { retour: string }) {
  const { ctx, api, setCtx, appli } = useEspace();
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
        <span className="texte"><strong>{t("Par e-mail")}</strong><span>{t("Un récapitulatif à chaque réservation")}</span></span>
        <span className="bascule"><input type="checkbox" role="switch" checked={alertes.email !== false} onChange={(e) => maj({ email: e.target.checked })} /><span className="piste" aria-hidden="true" /></span>
      </label>
      {appli ? <NotifsTelephone /> : null}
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
      <span className="titre-s">{t(titre)}</span>
      <div className="puces" role="group" aria-label={t(titre)}>
        {options.map(([val, l]) => <button key={val} className="puce" aria-pressed={ctx.salon[cle] === val} onClick={() => maj({ [cle]: val })}>{t(l)}</button>)}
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
  const libelle = t(a?.status === "offert" ? "Offert" : etat === "ok" ? "Actif" : etat === "relance" || a?.status === "past_due" || a?.status === "unpaid" ? "Paiement en échec" : "À activer");
  async function ouvrir(chemin: "portail" | "checkout") {
    if (demo) return setErreur(t("Démo : le paiement s'ouvre sur le vrai espace."));
    setOccupe(true); setErreur("");
    const r = await fetch(`/api/abonnement/${chemin}`, { method: "POST" }).then((x) => x.json()).catch(() => null);
    if (r?.url) { window.location.href = r.url; return; }
    setOccupe(false);
    setErreur(r?.dejaPaye ? t("Votre abonnement est déjà actif.") : t("Le paiement n'est pas encore disponible. Réessayez plus tard."));
  }
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Abonnement." retour={retour} />
      <div className="es-noire es-abo">
        <div className="haut"><span>{t("Abonnement")}</span><span className={etat === "ok" ? "es-actif" : "es-actif off"}>{libelle}</span></div>
        <div className="prix"><b>{fmtPrice(equipe ? 2999 : 1999)}</b><span> {t("/ mois")}</span></div>
        <small>{equipe ? t("Offre Équipe · dès 4 barbiers") : t("Offre Salon · 1 à 3 barbiers")}{a?.current_period_end && etat === "ok" ? ` · ${t("prochain prélèvement le {date}", { date: jourCourtIso(a.current_period_end) })}` : ""}</small>
      </div>
      {etat === "relance" ? <p className="message erreur" style={{ margin: 0 }}>{t("Le dernier paiement n'est pas passé. Mettez à jour votre carte : sans paiement, la réservation en ligne se ferme 7 jours après l'échec.")}</p> : null}
      {etat === "ferme" && a?.status !== "none" ? <p className="message erreur" style={{ margin: 0 }}>{t("Réservation en ligne fermée faute de paiement. Votre agenda reste accessible. Mettez à jour votre carte pour rouvrir.")}</p> : null}
      <div className="es-info"><span>{equipe ? t("Votre équipe compte 4 barbiers ou plus : offre Équipe. Vous repassez à {prix} si elle revient à 3.", { prix: fmtPrice(1999) }) : t("Dès le 4e barbier, vous passez à l'offre Équipe. Le changement est automatique.")}</span><em>{fmtPrice(equipe ? 1999 : 2999)} {t("/ mois")}</em></div>
      {a?.status === "offert" ? <p className="es-note">{t("Abonnement offert : rien à payer.")}</p> : a?.status === "none" || a?.status === "canceled" ? (
        <div className="double-pilule seul"><Bouton bloc disabled={occupe} onClick={() => ouvrir("checkout")}>{occupe ? t("Ouverture…") : t("Activer l'abonnement")}</Bouton></div>
      ) : (
        <>
          <button type="button" className="es-carte-bancaire" disabled={occupe} onClick={() => ouvrir("portail")}>
            <span className="cb" aria-hidden="true">CB</span><span className="txt">{t("Carte bancaire")}</span><u>{occupe ? t("Ouverture…") : t("Modifier")}</u>
          </button>
          <p className="es-groupe">{t("Factures")}</p>
          <button type="button" className="es-carte-bancaire" disabled={occupe} onClick={() => ouvrir("portail")}>
            <span className="txt">{t("Voir et télécharger mes factures")}</span><u>PDF</u>
          </button>
          <button type="button" className="es-resilier" disabled={occupe} onClick={() => ouvrir("portail")}>{t("Résilier l'abonnement")}</button>
        </>
      )}
      {erreur ? <p className="message" role="status" style={{ margin: 0 }}>{erreur}</p> : null}
      <p className="es-note">{t("Paiement sécurisé par Stripe.")} {t("TVA non applicable, art. 293 B du CGI.")}</p>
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
        <div><dt>{t("Prénom")}</dt><dd>{ctx.moi.first_name}</dd></div>
        <div><dt>{t("E-mail")}</dt><dd>{ctx.moi.email}</dd></div>
        <div><dt>{t("Salon")}</dt><dd>{ctx.salon.name}</dd></div>
        <div><dt>{t("Langue")}</dt><dd><SelecteurLangue /></dd></div>
      </dl>
      <p className="legende" style={{ margin: 0 }}>{t("Pour changer votre prénom affiché aux clients, demandez à {nom}.", { nom: ctx.membres.find((m) => m.role === "owner")?.first_name ?? t("votre gérant") })}</p>
    </div>
  );
}

/* ---------- Mon compte (e-mail, déconnexion, suppression) ---------- */
function MonCompte({ retour }: { retour: string }) {
  const { ctx, demo, appli } = useEspace();
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Mon compte." retour={retour} />
      <dl className="recap" style={{ margin: 0 }}>
        <div><dt>{t("E-mail")}</dt><dd>{ctx.moi.email}</dd></div>
        <div><dt>{t("Salon")}</dt><dd>{ctx.salon.name}</dd></div>
        <div><dt>{t("Langue")}</dt><dd><SelecteurLangue /></dd></div>
      </dl>
      {appli && !demo ? <NotifsTelephone /> : null}
      {demo ? <p className="es-note">{t("Démo : la suppression du compte est désactivée.")}</p> : <SupprimerCompte gerant={ctx.gerant} nomSalon={ctx.salon.name} />}
    </div>
  );
}

/* Dans l'appli mobile : pas de paiement ni de prix (règles Apple), on renvoie au site sans lien. */
function AbonnementAppli({ retour }: { retour: string }) {
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Abonnement." retour={retour} />
      <p className="es-note">{t("Votre abonnement se gère sur go-rdv.app, depuis votre navigateur.")}</p>
    </div>
  );
}

/** « Décembre 2026 » dans la langue courante. */
function moisLong(y: number, m: number): string {
  const s = new Intl.DateTimeFormat(locale(), { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(Date.UTC(y, m - 1, 15)));
  return s.charAt(0).toUpperCase() + s.slice(1);
}
/** Initiales des jours du lundi au dimanche (« L M M J V S D », « M T W T F S S »…). */
function initialesJours(): string[] {
  const f = new Intl.DateTimeFormat(locale(), { weekday: "narrow", timeZone: "UTC" });
  return Array.from({ length: 7 }, (_, i) => f.format(new Date(Date.UTC(2024, 0, 1 + i)))).map((x) => x.toUpperCase());
}
