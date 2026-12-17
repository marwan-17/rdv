"use client";
import { useCallback, useEffect, useState } from "react";
import { Bouton } from "@/components/ui/Bouton";
import { Fenetre } from "@/components/ui/Fenetre";
import { Champ } from "@/components/ui/Champs";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { ChoixCreneau, type Selection } from "@/components/salon/ChoixCreneau";
import { fmtPrice, parisDay } from "@/lib/time";
import { jourCourt } from "@/lib/creneaux";
import { libelleDuree } from "@/lib/metiers";
import { messageErreur, type Rdv } from "@/lib/espace/types";
import { dureeMin, heure, LIBELLE_STATUT, libelleSource, nomClient, telAffiche } from "@/lib/espace/format";
import { useEspace } from "./Contexte";
import { t } from "@/lib/i18n";

/** Fiche d'un rendez-vous (tiroir sur ordinateur, feuille sur téléphone). */
export function FicheRdv({ rdv, onFermer, onChange }: { rdv: Rdv | null; onFermer: () => void; onChange: () => void }) {
  const { ctx, api } = useEspace();
  const [mode, setMode] = useState<"fiche" | "deplacer" | "annuler">("fiche");
  const [histo, setHisto] = useState<{ venues: number; absences: number } | null>(null);
  const [sel, setSel] = useState<Selection | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    setMode("fiche"); setSel(null); setErreur(""); setHisto(null);
    if (rdv) api.historique(rdv.customer_id).then(setHisto).catch(() => setHisto(null));
  }, [rdv, api]);

  const charger = useCallback((m: string | null) => rdv?.service_id
    ? api.creneaux(rdv.service_id, m, parisDay(new Date()), 14)
    : Promise.resolve([]), [api, rdv]);

  if (!rdv) return null;
  const membre = ctx.membres.find((m) => m.id === rdv.member_id);
  const tel = rdv.customers?.phone;
  const passe = new Date(rdv.starts_at).getTime() <= Date.now();
  const actif = rdv.status === "confirmed";

  async function agir(f: () => Promise<void>) {
    setOccupe(true); setErreur("");
    try { await f(); onChange(); onFermer(); }
    catch (e) { setErreur(messageErreur(e)); }
    finally { setOccupe(false); }
  }

  return (
    <Fenetre ouverte onFermer={onFermer} titre={mode === "deplacer" ? t("Déplacer") : t("Rendez-vous")} tiroir>
      {mode === "fiche" ? (
        <>
          <div className="pile serree">
            <span className="grande-heure" style={{ fontSize: 48 }}>{heure(rdv.starts_at)}<span className="secondaire" style={{ fontSize: 28 }}> → {heure(rdv.ends_at)}</span></span>
            <span className="titre-l">{nomClient(rdv)}</span>
            {rdv.status !== "confirmed" ? <span className="badge contour" style={{ alignSelf: "flex-start" }}>{LIBELLE_STATUT[rdv.status]}</span> : null}
          </div>
          {actif || tel ? (
            <div className="grille-3">
              {tel ? <a className="btn secondaire" href={`tel:${tel}`}>{t("Appeler")}</a> : null}
              {tel ? <a className="btn secondaire" href={`sms:${tel}`}>{t("SMS")}</a> : null}
              {actif && rdv.service_id ? <button className="btn secondaire" onClick={() => setMode("deplacer")}>{t("Déplacer")}</button> : null}
            </div>
          ) : null}
          <dl className="recap" style={{ margin: 0 }}>
            <div><dt>{t("Prestation")}</dt><dd>{rdv.service_title}{rdv.price_cents != null ? ` · ${fmtPrice(rdv.price_cents)}` : ""}</dd></div>
            <div><dt>{t("Durée")}</dt><dd>{libelleDuree(dureeMin(rdv))}</dd></div>
            {ctx.gerant ? <div><dt>{t("Avec")}</dt><dd>{membre?.first_name ?? "—"}</dd></div> : null}
            {tel ? <div><dt>{t("Téléphone")}</dt><dd>{telAffiche(tel)}</dd></div> : null}
            <div><dt>{t("Réservé")}</dt><dd>{libelleSource(rdv)}</dd></div>
            {histo ? <div><dt>{t("Venues")}</dt><dd>{t("{n} fois", { n: histo.venues })}, {histo.absences > 1 ? t("{n} absences", { n: histo.absences }) : t("{n} absence", { n: histo.absences })}</dd></div> : null}
          </dl>
          {passe && rdv.status !== "cancelled" ? (
            <div className="pile serree">
              <span className="legende">{t("Le client est-il venu ?")}</span>
              <div className="grille-2">
                <button className="choix" aria-pressed={rdv.status === "done"} disabled={occupe} onClick={() => agir(() => api.statutRdv(rdv.id, rdv.status === "done" ? "confirmed" : "done"))}>{t("Venu")}</button>
                <button className="choix" aria-pressed={rdv.status === "no_show"} disabled={occupe} onClick={() => agir(() => api.statutRdv(rdv.id, rdv.status === "no_show" ? "confirmed" : "no_show"))}>{t("Absent")}</button>
              </div>
            </div>
          ) : null}
          {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
          {actif && !passe ? (
            <Bouton variante="lien" onClick={() => setMode("annuler")}>{t("Annuler le rendez-vous")}</Bouton>
          ) : null}
        </>
      ) : null}

      {mode === "annuler" ? (
        <>
          <p className="texte" style={{ margin: 0 }}>{t("Annuler le rendez-vous de {nom}, {jour} à {heure} ?", { nom: nomClient(rdv), jour: jourCourt(parisDay(new Date(rdv.starts_at))), heure: heure(rdv.starts_at) })}</p>
          <p className="secondaire" style={{ margin: 0 }}>{t("Le créneau redevient libre en ligne.")}{tel ? ` ${t("Pensez à prévenir le client.")}` : ""}</p>
          {tel ? <a className="btn secondaire bloc" href={`sms:${tel}?body=${encodeURIComponent(t("Bonjour, {salon} : nous devons annuler votre rendez-vous du {jour} à {heure}. Désolé, rappelez-nous pour en fixer un autre.", { salon: ctx.salon.name, jour: jourCourt(parisDay(new Date(rdv.starts_at))), heure: heure(rdv.starts_at) }))}`}>{t("Prévenir par SMS")}</a> : null}
          {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
          <Bouton bloc disabled={occupe} onClick={() => agir(async () => { await api.statutRdv(rdv.id, "cancelled"); api.notifier("annulation_salon", rdv.id); })}>{occupe ? t("Annulation…") : t("Oui, annuler")}</Bouton>
          <Bouton variante="secondaire" bloc onClick={() => setMode("fiche")}>{t("Garder le rendez-vous")}</Bouton>
        </>
      ) : null}

      {mode === "deplacer" ? (
        <>
          <p className="secondaire" style={{ margin: 0 }}>{nomClient(rdv)} · {rdv.service_title}</p>
          <ChoixCreneau
            membres={ctx.gerant ? ctx.membres.filter((m) => m.bookable) : []}
            membreInitial={rdv.member_id}
            resume={libelleDuree(dureeMin(rdv))}
            charger={charger}
            selection={sel}
            onSelection={setSel}
          />
          {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
          <DoublePilule gauche={sel ? `${jourCourt(sel.jour)} · ${sel.heure}` : t("Choisissez un horaire")}>
            <Bouton bloc disabled={!sel || occupe} onClick={() => sel && agir(async () => { await api.deplacerRdv(rdv.id, sel.starts_at, sel.membreChoisi); api.notifier("deplacement_salon", rdv.id, rdv.starts_at); })}>
              {occupe ? t("Déplacement…") : t("Déplacer le rendez-vous")}
            </Bouton>
          </DoublePilule>
          <Bouton variante="lien" onClick={() => setMode("fiche")}>{t("Retour à la fiche")}</Bouton>
        </>
      ) : null}
    </Fenetre>
  );
}

/** Planifier un rendez-vous pris au téléphone ou au comptoir. */
export function Planifier({ ouverte, onFermer, onAjout }: { ouverte: boolean; onFermer: () => void; onAjout: () => void }) {
  const { ctx, api } = useEspace();
  const [prenom, setPrenom] = useState("");
  const [tel, setTel] = useState("");
  const [service, setService] = useState(ctx.prestations[0]?.id ?? "");
  const [sel, setSel] = useState<Selection | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => { if (ouverte) { setPrenom(""); setTel(""); setSel(null); setErreur(""); } }, [ouverte]);

  const charger = useCallback((m: string | null) => service ? api.creneaux(service, m, parisDay(new Date()), 14) : Promise.resolve([]), [api, service]);
  const s = ctx.prestations.find((p) => p.id === service);

  async function ajouter() {
    if (!sel) return;
    const [p, ...n] = prenom.trim().split(/\s+/);
    if (!p) return setErreur(t("Indiquez le nom du client."));
    setOccupe(true); setErreur("");
    try {
      await api.ajouterRdv({ service, membre: sel.membreChoisi, starts_at: sel.starts_at, prenom: p, nom: n.join(" "), tel: tel.trim(), source: "phone" });
      onAjout(); onFermer();
    } catch (e) { setErreur(messageErreur(e)); }
    finally { setOccupe(false); }
  }

  return (
    <Fenetre ouverte={ouverte} onFermer={onFermer} titre={t("Un client au téléphone\u00a0?")}>
      <Champ label={t("Nom du client")} value={prenom} onChange={(e) => setPrenom(e.target.value)} placeholder={t("Prénom Nom")} autoComplete="off" maxLength={120} />
      <Champ label={t("Téléphone (facultatif)")} type="tel" inputMode="tel" value={tel} onChange={(e) => setTel(e.target.value)} placeholder="06 12 34 56 78" autoComplete="off" />
      <div className="puces" role="group" aria-label={t("Prestation")}>
        {ctx.prestations.map((p) => (
          <button key={p.id} type="button" className="puce" aria-pressed={p.id === service} onClick={() => { setService(p.id); setSel(null); }}>{p.title}</button>
        ))}
      </div>
      {s ? (
        <ChoixCreneau
          key={service}
          membres={ctx.gerant ? ctx.membres.filter((m) => m.bookable) : []}
          resume={`${s.title} · ${libelleDuree(s.duration_min)}`}
          charger={charger}
          selection={sel}
          onSelection={setSel}
        />
      ) : <p className="message">{t("Ajoutez d'abord une prestation dans les réglages.")}</p>}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <DoublePilule gauche={sel ? `${jourCourt(sel.jour)} · ${sel.heure}` : t("Choisissez un horaire")}>
        <Bouton bloc disabled={!sel || !prenom.trim() || occupe} onClick={ajouter}>{occupe ? t("Ajout…") : t("Ajouter le rendez-vous")}</Bouton>
      </DoublePilule>
    </Fenetre>
  );
}
