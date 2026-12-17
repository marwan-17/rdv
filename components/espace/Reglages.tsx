"use client";
import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ, Interrupteur } from "@/components/ui/Champs";
import { Fenetre } from "@/components/ui/Fenetre";
import { DUREES, JOURS, libelleDuree, ORDRE_JOURS, verifierSemaine, type Semaine } from "@/lib/metiers";
import { semaineDepuisLignes } from "@/lib/ouverture";
import { addDays, parisDay, parisToDate } from "@/lib/time";
import { messageErreur, type Absence, type Membre, type Prestation, type Salon } from "@/lib/espace/types";
import { jourCourtIso, heure } from "@/lib/espace/format";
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
  return { enregistrer, pied: <p className={etat && etat !== "ok" && etat !== "en-cours" ? "message erreur" : "legende"} style={{ margin: 0 }} role="status">{texte}</p> };
}

function Entete({ titre, intro, retour }: { titre: string; intro?: ReactNode; retour: string }) {
  return (
    <div className="pile serree" style={{ gap: 12 }}>
      <Retour href={retour} label="Réglages" />
      <TitreDegressif texte={titre} />
      {intro ? <p className="secondaire" style={{ margin: 0 }}>{intro}</p> : null}
    </div>
  );
}

/* ---------- Liste des réglages ---------- */
export function Reglages({ section, sousSection }: { section: Section | null; sousSection?: string }) {
  const { ctx, lien } = useEspace();
  const retour = lien("reglages");
  if (section) {
    const props = { retour };
    switch (section) {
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
  }
  const n = ctx.membres.length;
  const ouvre = (ctx.salon.options.hours ?? []).map((h) => h.weekday);
  const jours = ORDRE_JOURS.filter((j) => ouvre.includes(j));
  const resumeJours = jours.length ? `${JOURS[jours[0]].slice(0, 3).toLowerCase()}. – ${JOURS[jours[jours.length - 1]].slice(0, 3).toLowerCase()}.` : "";
  return (
    <div className="pile" style={{ gap: 20 }}>
      <div className="pile serree">
        <span className="surtitre">{ctx.salon.name}</span>
        <TitreDegressif texte="Réglages" />
      </div>
      {ctx.gerant ? (
        <>
          <Groupe titre="Votre salon">
            <Item href={lien("reglages/horaires")} titre="Horaires" detail={resumeJours} />
            <Item href={lien("reglages/fermetures")} titre="Fermetures, congés" />
            <Item href={lien("reglages/prestations")} titre="Prestations" detail={String(ctx.prestations.length)} />
            <Item href={lien("reglages/equipe")} titre="Équipe" detail={`${n} membre${n > 1 ? "s" : ""}`} />
            <Item href={lien("reglages/infos")} titre="Infos et photos" />
            <Item href={lien("reglages/regles")} titre="Règles de réservation" />
          </Groupe>
          <Groupe titre="Compte">
            <Item href={lien("reglages/alertes")} titre="Alertes" detail={ctx.salon.options.alerts?.email === false ? "aucune" : "e-mail"} />
            <Item href={lien("reglages/abonnement")} titre="Abonnement" detail={n >= 4 ? "29,99 € / mois" : "19,99 € / mois"} />
          </Groupe>
        </>
      ) : (
        <>
          <Groupe titre="Vous">
            <Item href={lien("reglages/profil")} titre="Mon profil" detail={ctx.moi.first_name} />
            <Item href={lien("reglages/mes-horaires")} titre="Mes horaires" />
            <Item href={lien("reglages/absences")} titre="Mes absences" />
          </Groupe>
        </>
      )}
      <form action="/auth/deconnexion" method="post">
        <button className="btn secondaire bloc">Se déconnecter</button>
      </form>
      {!ctx.gerant ? <p className="legende" style={{ margin: 0 }}>Horaires du salon, prestations, équipe et abonnement sont gérés par {ctx.membres.find((m) => m.role === "owner")?.first_name ?? "le gérant"}.</p> : null}
    </div>
  );
}

function Groupe({ titre, children }: { titre: string; children: ReactNode }) {
  return (
    <div className="pile serree">
      <span className="legende">{titre}</span>
      <div className="liste-reglages">{children}</div>
    </div>
  );
}
function Item({ href, titre, detail }: { href: string; titre: string; detail?: string }) {
  return <a href={href}><span><strong>{titre}</strong></span><span className="legende">{detail} ›</span></a>;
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
  return (
    <div className="pile colonne-reglage">
      <Entete titre={moi ? "Mes horaires." : `Horaires de ${m.first_name}.`} retour={retour}
        intro={`Vos clients ne voient que les créneaux où ${moi ? "vous êtes" : `${m.first_name} est`} là.`} />
      <div className="bascule large" role="group" aria-label="Type d'horaires">
        <button aria-pressed={!perso} onClick={() => basculer(false)}>Comme le salon</button>
        <button aria-pressed={perso} onClick={() => basculer(true)}>Personnalisés</button>
      </div>
      {s ? (perso ? <EditeurSemaine semaine={s} onChange={changer} onErreur={setErreur} /> : (
        <div className="carte bord pile serree">
          {ORDRE_JOURS.map((j) => (
            <div key={j} className="rang" style={{ justifyContent: "space-between" }}>
              <span>{JOURS[j]}</span>
              <span className="secondaire chiffre">{s[j].length ? s[j].map((p) => `${p.starts} – ${p.ends}`).join("  ·  ") : "Fermé"}</span>
            </div>
          ))}
        </div>
      )) : <p className="legende">Chargement…</p>}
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
  const nom = (a: Absence) => a.member_id ? ctx.membres.find((m) => m.id === a.member_id)?.first_name ?? "—" : "Tout le salon";
  const periode = (a: Absence) => {
    const d = new Date(a.starts_at), f = new Date(new Date(a.ends_at).getTime() - 1);
    const journee = heure(a.starts_at) === "00:00" && heure(a.ends_at) === "00:00";
    if (!journee) return `${jourCourtIso(d)}, ${heure(a.starts_at)} – ${heure(a.ends_at)}`;
    return parisDay(d) === parisDay(f) ? jourCourtIso(d) : `${jourCourtIso(d)} → ${jourCourtIso(f)}`;
  };
  return (
    <div className="pile colonne-reglage">
      <Entete titre={ctx.gerant ? "Fermetures et congés." : "Mes absences."} retour={retour}
        intro={ctx.gerant ? "Ces jours-là, vos clients ne peuvent pas réserver." : `Vos clients ne pourront plus réserver avec vous sur ces créneaux. ${ctx.membres.find((m) => m.role === "owner")?.first_name ?? "Le gérant"} les voit dans l'agenda.`} />
      {liste === null ? <p className="legende">Chargement…</p> : null}
      {liste?.length === 0 ? <p className="message">Aucune fermeture à venir.</p> : null}
      <div className="pile serree">
        {liste?.map((a) => (
          <div key={a.id} className="prestation" style={{ flexDirection: "row", alignItems: "center" }}>
            <div className="pile serree" style={{ flex: 1, gap: 0 }}>
              <strong style={{ fontWeight: 500 }}>{a.reason || (a.member_id ? `${nom(a)} absent` : "Fermé")}</strong>
              <span className="legende">{periode(a)}</span>
            </div>
            <span className="badge contour">{nom(a)}</span>
            {ctx.gerant || a.member_id === ctx.moi.id ? (
              <button className="croix" aria-label="Supprimer" onClick={async () => { await api.supprimerAbsence(a.id); charger(); }}>
                <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
              </button>
            ) : null}
          </div>
        ))}
      </div>
      <Bouton variante="secondaire" onClick={() => setAjout(true)}>{ctx.gerant ? "+ Ajouter une fermeture" : "+ Bloquer une absence"}</Bouton>
      <AjoutFermeture ouverte={ajout} onFermer={() => setAjout(false)} onAjout={charger} />
    </div>
  );
}

function AjoutFermeture({ ouverte, onFermer, onAjout }: { ouverte: boolean; onFermer: () => void; onAjout: () => void }) {
  const { ctx, api } = useEspace();
  const auj = parisDay(new Date());
  const [qui, setQui] = useState<string | null>(ctx.gerant ? null : ctx.moi.id);
  const [mode, setMode] = useState<"jours" | "heures">("jours");
  const [du, setDu] = useState(auj);
  const [au, setAu] = useState(auj);
  const [de, setDe] = useState("12:00");
  const [a, setA] = useState("14:00");
  const [motif, setMotif] = useState("");
  const [deja, setDeja] = useState<number | null>(null);
  const [occupe, setOccupe] = useState(false);
  const [erreur, setErreur] = useState("");
  const debut = mode === "jours" ? parisToDate(du, "00:00") : parisToDate(du, de);
  const fin = mode === "jours" ? parisToDate(addDays(au < du ? du : au, 1), "00:00") : parisToDate(du, a);
  const nbJours = mode === "jours" ? Math.round((fin.getTime() - debut.getTime()) / 86400000) : 0;

  useEffect(() => {
    if (!ouverte) return;
    let annule = false;
    api.rdvEntre(du, mode === "jours" ? (au < du ? du : au) : du).then((l) => {
      if (annule) return;
      setDeja(l.filter((r) => r.status === "confirmed" && (qui === null || r.member_id === qui)
        && new Date(r.starts_at) < fin && new Date(r.ends_at) > debut).length);
    }).catch(() => setDeja(null));
    return () => { annule = true; };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ouverte, du, au, de, a, mode, qui, api]);

  async function ajouter() {
    if (fin <= debut) return setErreur("La fin doit être après le début.");
    setOccupe(true); setErreur("");
    try {
      await api.ajouterAbsence({ member_id: qui, starts_at: debut.toISOString(), ends_at: fin.toISOString(), reason: motif.trim() });
      onAjout(); onFermer();
    } catch (e) { setErreur(messageErreur(e)); } finally { setOccupe(false); }
  }

  return (
    <Fenetre ouverte={ouverte} onFermer={onFermer} titre={ctx.gerant ? "Ajouter une fermeture" : "Bloquer une absence"}>
      {ctx.gerant ? (
        <div className="puces" role="group" aria-label="Qui">
          <button className="puce" aria-pressed={qui === null} onClick={() => setQui(null)}>Tout le salon</button>
          {ctx.membres.map((m) => <button key={m.id} className="puce" aria-pressed={qui === m.id} onClick={() => setQui(m.id)}>{m.first_name}</button>)}
        </div>
      ) : null}
      <div className="bascule large" role="group" aria-label="Durée">
        <button aria-pressed={mode === "jours"} onClick={() => setMode("jours")}>Journées entières</button>
        <button aria-pressed={mode === "heures"} onClick={() => setMode("heures")}>Quelques heures</button>
      </div>
      <div className="grille-2">
        <Champ label={mode === "jours" ? "Du" : "Le"} type="date" value={du} min={auj} onChange={(e) => { setDu(e.target.value); if (au < e.target.value) setAu(e.target.value); }} />
        {mode === "jours" ? <Champ label="Au (inclus)" type="date" value={au} min={du} onChange={(e) => setAu(e.target.value)} /> : (
          <div className="grille-2">
            <Champ label="De" type="time" value={de} step={300} onChange={(e) => setDe(e.target.value)} />
            <Champ label="À" type="time" value={a} step={300} onChange={(e) => setA(e.target.value)} />
          </div>
        )}
      </div>
      <Champ label="Motif (facultatif)" value={motif} maxLength={80} onChange={(e) => setMotif(e.target.value)} placeholder={ctx.gerant ? "Noël, congés…" : "Formation, rendez-vous perso…"} />
      {deja ? <p className="message" style={{ margin: 0 }}>{deja} rendez-vous {deja > 1 ? "sont déjà pris" : "est déjà pris"} sur cette période. Ils restent dans l&apos;agenda : prévenez les clients depuis leur fiche.</p> : null}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <Bouton bloc disabled={occupe} onClick={ajouter}>
        {occupe ? "Ajout…" : mode === "jours" ? `Ajouter (${nbJours} jour${nbJours > 1 ? "s" : ""})` : "Ajouter"}
      </Bouton>
    </Fenetre>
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
  const maj = (id: string, p: Partial<Prestation>) => enregistrer(async () => {
    await api.majPrestation(id, p);
    setCtx((c) => ({ ...c, prestations: c.prestations.map((x) => x.id === id ? { ...x, ...p } : x) }));
  });
  return (
    <div className="pile colonne-reglage">
      <Entete titre="Vos prestations." intro="Touchez un nom pour le modifier, puis la durée et le prix." retour={retour} />
      <div className="pile serree">
        {ctx.prestations.map((p) => (
          <div key={p.id} className="prestation">
            <div className="ligne">
              <input aria-label="Nom de la prestation" value={saisie[p.id]?.title ?? p.title} maxLength={80}
                onChange={(e) => setSaisie((s) => ({ ...s, [p.id]: { ...s[p.id], title: e.target.value } }))}
                onBlur={(e) => { const t = e.target.value.trim(); if (t && t !== p.title) maj(p.id, { title: t }); }} />
              <input className="prix" aria-label={`Prix de ${p.title} en euros`} inputMode="decimal" placeholder="Prix €" value={saisie[p.id]?.prix ?? ""}
                onChange={(e) => setSaisie((s) => ({ ...s, [p.id]: { ...s[p.id], prix: e.target.value } }))}
                onBlur={(e) => { const c = prixEnCentimes(e.target.value); if (!Number.isNaN(c) && c !== p.price_cents) maj(p.id, { price_cents: c }); }} />
            </div>
            <div className="puces" role="group" aria-label={`Durée de ${p.title}`}>
              {DUREES.map((d) => <button key={d} className="puce" aria-pressed={p.duration_min === d} onClick={() => maj(p.id, { duration_min: d })}>{libelleDuree(d)}</button>)}
              {ctx.prestations.length > 1 ? (
                <button className="mini sans-bord" onClick={() => enregistrer(async () => {
                  await api.retirerPrestation(p.id);
                  setCtx((c) => ({ ...c, prestations: c.prestations.filter((x) => x.id !== p.id) }));
                })}>Supprimer</button>
              ) : null}
            </div>
          </div>
        ))}
      </div>
      <Bouton variante="secondaire" onClick={() => enregistrer(async () => {
        const n = await api.ajouterPrestation({ title: "Nouvelle prestation", duration_min: 30, price_cents: null, position: ctx.prestations.length });
        setSaisie((s) => ({ ...s, [n.id]: { title: n.title, prix: "" } }));
        setCtx((c) => ({ ...c, prestations: [...c.prestations, n] }));
      })}>+ Ajouter une prestation</Bouton>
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

  const etat = (m: Membre) => m.role === "owner" ? "Connecté · gérant"
    : m.invite_status === "accepted" ? "A rejoint l'équipe" : m.invite_status === "sent" ? "Invitation envoyée" : "Pas encore invité";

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
        intro={<>Chacun a son agenda et ses horaires. Invitez vos barbiers par e-mail : ils se connectent sans mot de passe et ne voient que leurs rendez-vous. Dès le 4<sup>e</sup> : 29,99 € / mois.</>} />
      <div className="pile serree">
        {ctx.membres.map((m) => (
          <div key={m.id} className="prestation">
            <div className="ligne">
              <span className="avatar" aria-hidden="true">{m.first_name[0]}</span>
              <div className="pile serree" style={{ gap: 0, flex: 1 }}>
                <strong style={{ fontWeight: 500 }}>{m.first_name}{m.id === ctx.moi.id ? " (moi)" : ""}</strong>
                <span className="legende">{etat(m)}</span>
              </div>
              <a className="mini" href={lien(`reglages/equipe/${m.id}`)}>Horaires</a>
            </div>
            {m.role !== "owner" ? (
              <>
                <input type="email" aria-label={`E-mail de ${m.first_name}`} placeholder="E-mail" value={emails[m.id] ?? ""}
                  onChange={(e) => setEmails((x) => ({ ...x, [m.id]: e.target.value }))} disabled={m.invite_status === "accepted"}
                  style={{ border: "1px solid var(--perle)", borderRadius: 12, padding: "10px 12px", fontWeight: 400 }} />
                <div className="rang" style={{ justifyContent: "space-between" }}>
                  {m.invite_status !== "accepted" ? (
                    <button className={m.invite_status === "sent" ? "mini" : "btn"} style={m.invite_status === "sent" ? undefined : { minHeight: 36, padding: "6px 16px", fontSize: 13 }}
                      onClick={() => inviter(m)}>{m.invite_status === "sent" ? "Renvoyer l'invitation" : "Inviter"}</button>
                  ) : <span className="legende">{m.email}</span>}
                  <Interrupteur label="Prend des clients" checked={m.bookable} onChange={(v) => enregistrer(async () => {
                    await api.majMembre(m.id, { bookable: v });
                    setCtx((c) => ({ ...c, membres: c.membres.map((x) => x.id === m.id ? { ...x, bookable: v } : x) }));
                  })} />
                </div>
                <button className="mini sans-bord" style={{ alignSelf: "flex-start" }} onClick={() => enregistrer(async () => {
                  await api.retirerMembre(m.id);
                  setCtx((c) => ({ ...c, membres: c.membres.filter((x) => x.id !== m.id) }));
                })}>Retirer de l&apos;équipe</button>
              </>
            ) : (
              <div className="rang" style={{ justifyContent: "space-between" }}>
                <span className="legende">{m.email}</span>
                <Interrupteur label="Prend des clients" checked={m.bookable} onChange={(v) => enregistrer(async () => {
                  await api.majMembre(m.id, { bookable: v });
                  setCtx((c) => ({ ...c, membres: c.membres.map((x) => x.id === m.id ? { ...x, bookable: v } : x) }));
                })} />
              </div>
            )}
          </div>
        ))}
        {nouveau ? (
          <div className="prestation">
            <input aria-label="Prénom" placeholder="Prénom" value={nouveau.prenom} autoFocus maxLength={60} onChange={(e) => setNouveau({ ...nouveau, prenom: e.target.value })} />
            <input type="email" aria-label="E-mail (pour l'inviter)" placeholder="E-mail (pour l'inviter)" value={nouveau.email} onChange={(e) => setNouveau({ ...nouveau, email: e.target.value })}
              style={{ border: "1px solid var(--perle)", borderRadius: 12, padding: "10px 12px", fontWeight: 400 }} />
            <div className="rang"><button className="btn" style={{ minHeight: 36, padding: "6px 16px", fontSize: 13 }} onClick={ajouter}>Ajouter</button><button className="mini sans-bord" onClick={() => setNouveau(null)}>Annuler</button></div>
          </div>
        ) : null}
      </div>
      {!nouveau ? <Bouton variante="secondaire" onClick={() => setNouveau({ prenom: "", email: "" })}>+ Ajouter un barbier</Bouton> : null}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : pied}

      <Fenetre ouverte={confirmer} onFermer={() => setConfirmer(false)} titre="Passer à l'offre Équipe ?">
        <p className="texte" style={{ margin: 0 }}>Avec {nouveau?.prenom || "ce barbier"}, votre équipe compte <strong>4 personnes</strong>. Votre abonnement passe à l&apos;offre Équipe, au prorata dès aujourd&apos;hui.</p>
        <dl className="recap" style={{ margin: 0 }}>
          <div><dt>Aujourd&apos;hui</dt><dd>Salon · 19,99 €</dd></div>
          <div><dt>Avec {nouveau?.prenom || "lui"}</dt><dd>Équipe · 29,99 € / mois</dd></div>
        </dl>
        <p className="legende" style={{ margin: 0 }}>Vous repassez à 19,99 € si l&apos;équipe revient à 3.</p>
        <Bouton bloc onClick={ajouter}>Ajouter {nouveau?.prenom} et passer à 29,99 €</Bouton>
        <Bouton variante="secondaire" bloc onClick={() => setConfirmer(false)}>Annuler</Bouton>
      </Fenetre>

      <Fenetre ouverte={!!lienManuel} onFermer={() => setLienManuel(null)} titre="Invitation prête">
        <p className="texte" style={{ margin: 0 }}>L&apos;e-mail n&apos;a pas pu partir pour le moment. Envoyez ce lien à {lienManuel?.prenom} par SMS ou WhatsApp : il est valable 7 jours.</p>
        <div className="lien-page"><span>{lienManuel?.lien}</span><button className="mini" onClick={() => navigator.clipboard.writeText(lienManuel?.lien ?? "")}>Copier</button></div>
        <a className="btn bloc" href={`https://wa.me/?text=${encodeURIComponent(`${owner?.first_name ?? ""} t'invite sur l'agenda de ${ctx.salon.name} : ${lienManuel?.lien ?? ""}`)}`} target="_blank" rel="noreferrer">Envoyer par WhatsApp</a>
      </Fenetre>
    </div>
  );
}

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
  const [v, setV] = useState({ name: ctx.salon.name, address: ctx.salon.address, postal_code: ctx.salon.postal_code, city: ctx.salon.city,
    phone: ctx.salon.phone, instagram: ctx.salon.socials.instagram ?? "", google_review_url: ctx.salon.google_review_url ?? "" });
  const [envoi, setEnvoi] = useState(false);
  const photos = ctx.salon.photos;
  const majSalon = (p: Partial<Salon>) => enregistrer(async () => { await api.majSalon(p); setCtx((c) => ({ ...c, salon: { ...c.salon, ...p } })); });
  const champ = (cle: keyof typeof v, label: string, extra: Record<string, unknown> = {}) => (
    <Champ label={label} value={v[cle]} onChange={(e) => setV({ ...v, [cle]: e.target.value })} {...extra}
      onBlur={() => {
        if (cle === "instagram") return majSalon({ socials: { ...ctx.salon.socials, instagram: v.instagram.trim().replace(/^@/, "") } });
        if (cle === "google_review_url") return majSalon({ google_review_url: v.google_review_url.trim() || null });
        if (cle === "name" && v.name.trim().length < 2) return;
        if (v[cle] !== (ctx.salon[cle as keyof Salon] ?? "")) majSalon({ [cle]: cle === "phone" ? v.phone.replace(/[^0-9+]/g, "") : v[cle].trim() } as Partial<Salon>);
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
      <div className="pile serree">
        <div className="rang" style={{ justifyContent: "space-between" }}>
          <span className="legende">{photos.length} photo{photos.length > 1 ? "s" : ""} sur 8</span>
          {photos.length < 8 ? (
            <label className="mini" style={{ display: "inline-flex", alignItems: "center" }}>
              {envoi ? "Envoi…" : "Ajouter des photos"}
              <input type="file" accept="image/*" multiple className="sr" onChange={(e) => ajouterPhotos(e.target.files)} disabled={envoi} />
            </label>
          ) : null}
        </div>
        <div className="grille-photos">
          {photos.map((p, i) => (
            <div key={p} className="photo">
              <img src={p} alt={`Photo ${i + 1}`} />
              <button className="croix" aria-label={`Retirer la photo ${i + 1}`} onClick={() => majSalon({ photos: photos.filter((x) => x !== p) })}>×</button>
            </div>
          ))}
          {photos.length === 0 ? <p className="legende" style={{ gridColumn: "1 / -1" }}>Ajoutez des photos du salon et de vos coupes : elles s&apos;affichent en haut de votre page.</p> : null}
        </div>
      </div>
      {champ("name", "Nom", { maxLength: 80 })}
      {champ("address", "Adresse")}
      <div className="grille-2">{champ("postal_code", "Code postal", { inputMode: "numeric" })}{champ("city", "Ville")}</div>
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
      <div className="carte bord pile serree">
        <Interrupteur label="Par e-mail" detail="Un message à chaque réservation ou annulation en ligne" checked={alertes.email !== false} onChange={(v) => maj({ email: v })} />
      </div>
      <p className="legende" style={{ margin: 0 }}>Les alertes sur le téléphone arrivent avec l&apos;application installée sur l&apos;écran d&apos;accueil.</p>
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
      <div className="carte bord pile serree">
        <div className="rang" style={{ justifyContent: "space-between" }}>
          <span className="legende">Abonnement</span>
          <span className={`badge ${etat === "ok" ? "ouvert" : "ferme"}`}><span className="point" />{libelle}</span>
        </div>
        <span className="titre-l chiffre">{equipe ? "29,99 €" : "19,99 €"} <span className="secondaire titre-s">/ mois</span></span>
        <span className="legende">Offre {equipe ? "Équipe · dès 4 barbiers" : "Salon · 1 à 3 barbiers"}{a?.current_period_end && etat === "ok" ? ` · prochain prélèvement le ${jourCourtIso(a.current_period_end)}` : ""}</span>
      </div>
      {etat === "relance" ? <p className="message erreur" style={{ margin: 0 }}>Le dernier paiement n&apos;est pas passé. Mettez à jour votre carte : sans paiement, la réservation en ligne se ferme 7 jours après l&apos;échec.</p> : null}
      {etat === "ferme" && a?.status !== "none" ? <p className="message erreur" style={{ margin: 0 }}>Réservation en ligne fermée faute de paiement. Votre agenda reste accessible. Mettez à jour votre carte pour rouvrir.</p> : null}
      {!equipe ? <p className="secondaire" style={{ margin: 0 }}>Dès le 4<sup>e</sup> barbier, vous passez à l&apos;offre Équipe (29,99 € / mois). Le changement est automatique, au prorata.</p> : null}
      {a?.status === "offert" ? null : a?.status === "none" || a?.status === "canceled" ? (
        <Bouton bloc disabled={occupe} onClick={() => ouvrir("checkout")}>{occupe ? "Ouverture…" : "Activer l'abonnement"}</Bouton>
      ) : (
        <Bouton variante="secondaire" bloc disabled={occupe} onClick={() => ouvrir("portail")}>{occupe ? "Ouverture…" : "Carte bancaire, factures, résiliation"}</Bouton>
      )}
      {erreur ? <p className="message" role="status" style={{ margin: 0 }}>{erreur}</p> : null}
      <p className="legende" style={{ margin: 0 }}>Paiement sécurisé par Stripe. TVA non applicable, art. 293 B du CGI.</p>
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

