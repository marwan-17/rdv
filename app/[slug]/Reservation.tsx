"use client";
import { locale, t, type Langue } from "@/lib/i18n";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ, SaisieCode } from "@/components/ui/Champs";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { PageSalon, type PrestationPublique } from "@/components/salon/PageSalon";
import { ChoixCreneau, type Selection } from "@/components/salon/ChoixCreneau";
import { Etoiles } from "@/components/salon/Etoiles";
import { Illustration } from "@/components/salon/Illustration";
import { metier, libelleDuree } from "@/lib/metiers";
import { etatOuverture, semaineDepuisLignes } from "@/lib/ouverture";
import { jourCourt, quandRelatif, heureAffichee, type CreneauBrut } from "@/lib/creneaux";
import { parisDay, parisTime, fmtDayLong, fmtPrice } from "@/lib/time";

export type SalonData = {
  id: string; slug: string; name: string; trade: string; address: string; postal_code: string; city: string; phone: string;
  photos: string[]; socials: { instagram?: string; tiktok?: string; facebook?: string }; google_review_url: string | null;
  booking_days: number; cancel_notice_minutes: number; reservable: boolean;
  services: PrestationPublique[];
  members: { id: string; first_name: string; slug: string; services: string[] }[];
  hours: { weekday: number; starts: string; ends: string }[];
  langue?: Langue; pays?: string;
};

type Etape = "salon" | "creneau" | "coordonnees" | "recap" | "code" | "confirme";
type Resultat = { token: string; starts_at: string; member: string; service: string };

const MESSAGES: Record<string, string> = {
  SLOT_TAKEN: "Ce créneau vient d'être pris. Choisissez-en un autre.",
  INVALID_PHONE: "Ce numéro de téléphone ne semble pas valide.",
  INVALID_EMAIL: "Cette adresse e-mail ne semble pas valide.",
  INVALID_NAME: "Indiquez votre prénom.",
  TOO_MANY_BOOKINGS: "Vous avez déjà plusieurs rendez-vous à venir dans ce salon. Gérez-les depuis le lien reçu par e-mail.",
  RATE_LIMITED: "Trop de réservations en ce moment. Réessayez dans quelques minutes ou appelez le salon.",
  BOOKING_CLOSED: "La réservation en ligne est fermée pour le moment. Appelez le salon.",
  EMAIL_REQUIRED: "Première réservation dans ce salon : indiquez votre e-mail, on vous envoie un code pour confirmer.",
  CODE_INVALID: "Ce code n'est pas le bon. Vérifiez l'e-mail reçu.",
  CODE_EXPIRED: "Ce code n'est plus valable. Demandez-en un nouveau.",
  CODE_TOO_SOON: "Un code vient de partir. Attendez quelques secondes avant d'en redemander un.",
  ENVOI: "L'e-mail n'a pas pu partir. Vérifiez votre adresse ou appelez le salon.",
};

const notifier = (evenement: string, token: string, ancien?: string) =>
  fetch("/api/notifier", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ evenement, token, ancien }), keepalive: true }).catch(() => {});

/** brouillon : page préparée pour un salon pas encore inscrit (/demo/<code>), rien n'est envoyé ni enregistré.
 * dansTelephone : parcours joué dans l'aperçu de l'inscription (mise en page mobile, sans historique du navigateur ni liens sortants). */
export function Reservation({ salon: salonInitial, demo = false, membreSlug, dansTelephone = false, brouillon = false }: { salon: SalonData; demo?: boolean; brouillon?: boolean; membreSlug?: string; dansTelephone?: boolean }) {
  const racine = useRef<HTMLDivElement>(null);
  const [salon, setSalon] = useState(salonInitial);
  // Démo : reprend le salon saisi dans la démo de l'inscription (/design/mise-en-place), s'il y en a un.
  useEffect(() => {
    if (!demo || dansTelephone || brouillon) return;
    try {
      const c = JSON.parse(sessionStorage.getItem("demo-salon") ?? "null");
      if (!c?.nom) return;
      const services = (c.prestations as PrestationPublique[]).map((p, i) => ({ ...p, id: `d${i}` }));
      setSalon((s) => ({
        ...s, name: c.nom, trade: c.trade, address: c.adresse, city: c.ville, phone: c.telephone, photos: c.photos ?? [],
        socials: {}, services, hours: c.heures?.length ? c.heures : s.hours,
        members: s.members.map((m) => ({ ...m, services: services.map((x) => x.id) })),
      }));
    } catch { /* démo sans saisie */ }
  }, [demo, dansTelephone, brouillon]);
  // Lien perso d'un barbier (/salon/prenom) : il est présélectionné.
  const membrePerso = salon.members.find((x) => x.slug === membreSlug)?.id ?? null;
  const [etape, setEtape] = useState<Etape>("salon");
  const [service, setService] = useState<string | null>(null);
  const [prochain, setProchain] = useState<{ jour: string; heure: string } | null | undefined>(undefined);
  const [sel, setSel] = useState<Selection | null>(null);
  // Aperçu de l'inscription : coordonnées fictives déjà remplies, pour montrer le résultat sans rien taper.
  const [client, setClient] = useState(dansTelephone
    ? { prenom: "Camille", nom: "Martin", tel: "06 12 34 56 78", email: "camille.martin@exemple.fr" }
    : { prenom: "", nom: "", tel: "", email: "" });
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [resultat, setResultat] = useState<Resultat | null>(null);
  const [code, setCode] = useState("");

  const m = metier(salon.trade);
  const prestation = salon.services.find((s) => s.id === service) ?? null;
  const membres = useMemo(() => salon.members.filter((x) => !service || x.services.includes(service)), [salon.members, service]);
  const nomMembre = (id: string | null | undefined) => salon.members.find((x) => x.id === id)?.first_name ?? "";
  const ouverture = useMemo(() => etatOuverture(semaineDepuisLignes(salon.hours)), [salon.hours]);
  const aujourdhui = parisDay(new Date());

  const charger = useCallback(async (membre: string | null): Promise<CreneauBrut[]> => {
    if (!service) return [];
    if (demo) return creneauxDemo(salon, membre);
    const { data, error } = await supabaseBrowser().rpc("disponibilites", {
      p_slug: salon.slug, p_service: service, p_member: membre, p_debut: aujourdhui, p_jours: 14,
    });
    if (error) throw error;
    return (data ?? []) as CreneauBrut[];
  }, [service, salon, aujourdhui, demo]);

  // Prochain créneau libre de la prestation choisie (pied de la page salon).
  useEffect(() => {
    if (!service) return;
    let annule = false;
    setProchain(undefined);
    charger(membrePerso).then((l) => {
      if (annule) return;
      const p = l[0];
      setProchain(p ? { jour: parisDay(new Date(p.starts_at)), heure: parisTime(new Date(p.starts_at)) } : null);
    }).catch(() => !annule && setProchain(null));
    return () => { annule = true; };
  }, [service, charger, membrePerso]);

  // Visite de la page (statistiques de « Ma page »).
  useEffect(() => {
    if (demo) return;
    supabaseBrowser().rpc("compter_vue", { p_slug: salon.slug, p_membre: membreSlug ?? null }).then(() => {}, () => {});
  }, [demo, salon.slug, membreSlug]);

  // Retour du téléphone = étape précédente.
  const AVANT: Partial<Record<Etape, Etape>> = { creneau: "salon", coordonnees: "creneau", recap: "coordonnees", code: "recap" };
  useEffect(() => {
    if (dansTelephone) return;
    const f = () => setEtape((e) => AVANT[e] ?? e);
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dansTelephone]);
  function aller(e: Etape) {
    setErreur("");
    if (!dansTelephone && e !== "confirme") history.pushState({ e }, "");
    setEtape(e);
    if (dansTelephone) racine.current?.scrollTo({ top: 0 });
    else window.scrollTo({ top: 0 });
  }
  const reculer = () => (dansTelephone ? (setErreur(""), setEtape((e) => AVANT[e] ?? e)) : history.back());

  const membreAffiche = sel ? (sel.membreChoisi ? nomMembre(sel.membreChoisi) : sel.membresLibres.length === 1 ? nomMembre(sel.membresLibres[0]) : t("Peu importe")) : "";

  async function confirmer(renvoyer = false) {
    if (!sel || !service) return;
    setOccupe(true); setErreur("");
    if (demo && (dansTelephone || brouillon)) return reserver(""); // aperçu de l'inscription : pas d'écran du code, on montre le résultat
    if (demo) { await new Promise((r) => setTimeout(r, 500)); setOccupe(false); setCode(""); return aller("code"); } // démo : on montre l'écran du code
    // Première réservation dans ce salon : un code part par e-mail avant de confirmer (anti-robots).
    if (etape !== "code" || renvoyer) {
      const r = await fetch("/api/reservation/code", { method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ slug: salon.slug, telephone: client.tel, email: client.email }) }).then((x) => x.json()).catch(() => ({ erreur: "ERREUR" }));
      // Base pas encore à jour (0010 non appliquée) : on réserve comme avant, sans code.
      if (r.erreur && !MESSAGES[r.erreur] && r.erreur !== "EMAIL_REQUIRED") return reserver("");
      if (r.erreur) {
        setOccupe(false);
        if (r.erreur === "EMAIL_REQUIRED" || r.erreur === "INVALID_EMAIL") { aller("coordonnees"); setErreur(t(MESSAGES[r.erreur])); return; }
        return setErreur(MESSAGES[r.erreur] ? t(MESSAGES[r.erreur]) : t("La réservation n'a pas abouti. Vérifiez votre connexion et réessayez."));
      }
      if (r.besoin) { setOccupe(false); setCode(""); return aller("code"); }
    }
    await reserver("");
  }

  async function reserver(saisi: string) {
    if (!sel || !service) return;
    setOccupe(true); setErreur("");
    if (demo) {
      await new Promise((r) => setTimeout(r, 900));
      setResultat({ token: "demo", starts_at: sel.starts_at, member: sel.membreChoisi ? nomMembre(sel.membreChoisi) : nomMembre(sel.membresLibres[0]), service: prestation!.title });
      setOccupe(false);
      return aller("confirme");
    }
    const args = {
      p_slug: salon.slug, p_service: service, p_member: sel.membreChoisi, p_starts: sel.starts_at,
      p_first_name: client.prenom, p_last_name: client.nom, p_phone: client.tel, p_email: client.email,
    };
    let { data, error } = await supabaseBrowser().rpc("reserver", { ...args, p_code: saisi || null });
    // Base pas encore à jour (fonction sans p_code) : même appel sans le code.
    if (error?.code === "PGRST202") ({ data, error } = await supabaseBrowser().rpc("reserver", args));
    setOccupe(false);
    const refus = (data as { erreur?: string } | null)?.erreur;
    if (refus) { setCode(""); return setErreur(t(MESSAGES[refus] ?? "La réservation n'a pas abouti. Vérifiez votre connexion et réessayez.")); }
    if (error || !data) {
      const code = Object.keys(MESSAGES).find((k) => error?.message?.includes(k));
      setErreur(code ? t(MESSAGES[code]) : t("La réservation n'a pas abouti. Vérifiez votre connexion et réessayez."));
      if (code === "SLOT_TAKEN") { setSel(null); setEtape("creneau"); }
      return;
    }
    setResultat(data as Resultat);
    notifier("reservation", (data as Resultat).token);
    aller("confirme");
  }

  const fermee = !salon.reservable;
  const telephone = salon.phone.replace(/[^0-9+]/g, "");
  // Zone principale de la page (repère pour les lecteurs d'écran) ; simple bloc dans l'aperçu « téléphone » de l'inscription.
  const Racine = dansTelephone ? "div" : "main";

  return (
    <Racine ref={racine} className={dansTelephone ? "page-client dans-tel" : salon.photos.length ? "page-client ordi" : "page-client ordi sans-photos"}>
      {dansTelephone ? null : <Galerie salon={salon} resume={etape === "salon" || etape === "confirme" || !prestation ? null : [
        { label: t("Prestation"), valeur: `${prestation.title} · ${libelleDuree(prestation.duration_min)}${prestation.price_cents != null ? ` · ${fmtPrice(prestation.price_cents)}` : ""}` },
        ...(sel && etape !== "creneau" ? [{ label: t("Créneau"), valeur: `${capitaliser(fmtDayLong(sel.starts_at))} · ${heureAffichee(sel.heure)}` }, { label: t("Avec"), valeur: membreAffiche }] : []),
      ]} />}
      <div className="colonne-resa">
        {etape === "salon" && (
          <PageSalon
            salon={{ nom: salon.name, metier: m.label, ville: salon.city, adresse: salon.address, telephone: salon.phone, photos: salon.photos, ouverture, reseaux: salon.socials }}
            prestations={salon.services} choisie={service}
            onChoisir={(id) => { setService(id); setSel(null); }}
            pied={fermee ? (
              <div className="message">{t("La réservation en ligne est fermée pour le moment.")}{telephone ? <> {t("Appelez le salon :")} <a href={`tel:${telephone}`}>{salon.phone}</a>.</> : null}</div>
            ) : service ? (
              <div className="cl-pied">
                <DoublePilule gauche={t("Prochain créneau")} droite={prochain === undefined ? "…" : prochain ? `${quandRelatif(prochain.jour, aujourdhui)} ${heureAffichee(prochain.heure)}` : t("aucun")}>
                  <Bouton bloc onClick={() => aller("creneau")} disabled={prochain === null}>{t("Choisir un créneau")}</Bouton>
                </DoublePilule>
              </div>
            ) : null}
          />
        )}

        {etape !== "salon" && etape !== "confirme" && (
          <div className="cl-ecran">
            <div className="cl-tete">
              <Retour onClick={reculer} />
              <div className="progression" aria-hidden="true">
                {(["creneau", "coordonnees", "recap"] as Etape[]).map((x) => <span key={x} className={x === (etape === "code" ? "recap" : etape) ? "courant" : ""} />)}
              </div>
            </div>

            {etape === "creneau" && prestation && (
              <div className="cl-corps">
                <TitreDegressif texte={t("Quand venez-vous\u00a0?")} className="cl-titre" />
                <ChoixCreneau membres={membres} membreInitial={membres.some((x) => x.id === membrePerso) ? membrePerso : null} resume={`${prestation.title} · ${libelleDuree(prestation.duration_min)}`}
                  charger={charger} selection={sel} onSelection={setSel} />
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="cl-pied">
                  <DoublePilule gauche={sel ? `${jourCourt(sel.jour)}${membreAffiche ? ` · ${membreAffiche}` : ""}` : t("Choisissez un horaire")} droite={sel ? heureAffichee(sel.heure) : undefined}>
                    <Bouton bloc disabled={!sel} onClick={() => aller("coordonnees")}>{t("Continuer")}</Bouton>
                  </DoublePilule>
                </div>
              </div>
            )}

            {etape === "coordonnees" && sel && (
              <form className="cl-corps g16" onSubmit={(e) => {
                e.preventDefault();
                if (!client.prenom.trim()) return setErreur(t("Indiquez votre prénom."));
                if (client.tel.replace(/\D/g, "").length < 9) return setErreur(t("Indiquez un numéro de téléphone complet."));
                if (client.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email.trim())) return setErreur(t("Cette adresse e-mail ne semble pas valide."));
                aller("recap");
              }}>
                <TitreDegressif texte={t("Vos coordonnées")} className="cl-titre" />
                <div className="grille-2">
                  <Champ label={t("Prénom")} value={client.prenom} onChange={(e) => setClient({ ...client, prenom: e.target.value })} autoComplete="given-name" required maxLength={60} />
                  <Champ label={t("Nom")} value={client.nom} onChange={(e) => setClient({ ...client, nom: e.target.value })} autoComplete="family-name" maxLength={60} />
                </div>
                <Champ label={t("Téléphone")} type="tel" inputMode="tel" value={client.tel} onChange={(e) => setClient({ ...client, tel: e.target.value })} autoComplete="tel" required />
                <Champ label={t("E-mail (pour la confirmation)")} type="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} autoComplete="email"
                  aide={t("À votre première réservation ici, on vous y envoie un code pour confirmer.")} />
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="cl-pied">
                  <DoublePilule gauche={`${jourCourt(sel.jour)} · ${heureAffichee(sel.heure)}`} droite={membreAffiche}>
                    <Bouton type="submit" bloc>{t("Continuer")}</Bouton>
                  </DoublePilule>
                </div>
              </form>
            )}

            {etape === "recap" && sel && prestation && (
              <div className="cl-corps">
                <TitreDegressif texte={t("On vérifie\u00a0?")} className="cl-titre" />
                <dl className="cl-recap">
                  <div className="quand">
                    <span className="heure">{heureAffichee(sel.heure)}</span>
                    <span className="date">{dateDeuxLignes(sel.starts_at)}</span>
                  </div>
                  <div className="ligne"><dt>{t("Prestation")}</dt><dd>{prestation.title}, {libelleDuree(prestation.duration_min)}</dd></div>
                  <div className="ligne"><dt>{t("Lieu")}</dt><dd>{salon.name}{salon.address ? `, ${salon.address}` : ""}</dd></div>
                  <div className="ligne"><dt>{t("Avec")}</dt><dd>{membreAffiche}</dd></div>
                  <div className="ligne"><dt>{t("Au nom de")}</dt><dd>{`${client.prenom} ${client.nom}`.trim()}</dd></div>
                </dl>
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="cl-pied">
                  <DoublePilule gauche={t("Tout est bon ?")} droite={t("1 dernier geste")}>
                    <Bouton bloc onClick={() => confirmer()} disabled={occupe}>{occupe ? t("Réservation…") : t("Confirmer le rendez-vous")}</Bouton>
                  </DoublePilule>
                </div>
              </div>
            )}

            {etape === "code" && sel && (
              <div className="cl-corps g16">
                <TitreDegressif texte={t("Entrez le code reçu.")} className="cl-titre" />
                <p className="secondaire" style={{ margin: 0 }}>
                  {t("Envoyé à")} <strong style={{ color: "var(--noir)", fontWeight: 500 }}>{client.email}</strong>. {t("Il est valable 15 minutes. Regardez aussi dans les courriers indésirables.")}
                </p>
                <SaisieCode valeur={code} onChange={setCode} surComplet={(v) => reserver(v)} desactive={occupe} />
                <div className="rang legende" style={{ justifyContent: "space-between" }}>
                  <span>{occupe ? t("Réservation…") : t("Vérification automatique au 6e chiffre.")}</span>
                  <button type="button" className="btn lien" style={{ fontSize: 13 }} onClick={() => confirmer(true)} disabled={occupe}>{t("Renvoyer")}</button>
                </div>
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
              </div>
          )}
          </div>
        )}

        {etape === "confirme" && resultat && (
          <div className="cl-ecran">
            <div className="cl-confirme">
              <Illustration />
              <TitreDegressif texte={t("C'est réservé.")} anime className="cl-titre" />
              <p className="quoi">{t("{jour} à {heure} avec {nom}", { jour: capitaliser(fmtDayLong(resultat.starts_at)), heure: heureAffichee(parisTime(new Date(resultat.starts_at))), nom: resultat.member })}<br />{salon.name}{salon.address ? `, ${salon.address}` : ""}</p>
              {client.email && !brouillon ? <p className="cl-libelle">{t("Confirmation envoyée à {email}", { email: client.email })}</p> : null}
              {brouillon ? <p className="cl-libelle">Voilà ce que vivent vos clients. Ceci est un essai : aucun rendez-vous n&apos;a été pris.</p>
              : <Etoiles nom={salon.name} avis={salon.google_review_url} instagram={salon.socials?.instagram} />}
            </div>
            {brouillon ? (
              <div className="cl-pied">
                <a className="btn bloc" href="/connexion">Créer ma vraie page</a>
                <div className="duo">
                  <a className="btn" href="https://ig.me/m/go.rdv">Écrire à Marwan</a>
                  <a className="btn" href="/tarifs">Voir le prix</a>
                </div>
              </div>
            ) : <div className="cl-pied">
              <a className="btn bloc" href={demo ? "#" : `/rdv/${resultat.token}/agenda.ics`}>{t("Ajouter à mon agenda")}</a>
              <div className="duo">
                <a className="btn" target="_blank" rel="noopener"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${salon.name} ${salon.address} ${salon.city}`)}`}>{t("Itinéraire")}</a>
                <a className="btn" href={demo ? "/design/rdv" : `/rdv/${resultat.token}`}>{t("Modifier ou annuler")}</a>
              </div>
            </div>}
          </div>
        )}
      </div>
    </Racine>
  );
}

/** « mardi » / « 16 décembre » sous la grande heure du récapitulatif. */
function dateDeuxLignes(iso: string) {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { timeZone: "Europe/Paris", ...o }).format(new Date(iso));
  return <>{f({ weekday: "long" })}<br />{f({ day: "numeric", month: "long" })}</>;
}


function capitaliser(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

/** Ordinateur, à gauche (maquette client ordinateur) : photos du salon, ou pendant la réservation une grande photo avec le résumé. */
function Galerie({ salon, resume }: { salon: SalonData; resume: { label: string; valeur: string }[] | null }) {
  const [une, ...autres] = salon.photos;
  // Sans photo (maquette 1 bis / 2 bis) : pas de grand bloc, seulement la carte récap à gauche de la colonne pendant la réservation.
  if (!une) {
    if (!resume) return null;
    return (
      <div className="galerie flottante">
        <div className="carte-resume">
          <span className="surtitre">{metier(salon.trade).label} · {salon.city}</span>
          <TitreDegressif texte={salon.name} as="p" className="nom" />
          {resume.map((r) => <div key={r.label} className="ligne"><span>{r.label}</span><strong>{r.valeur}</strong></div>)}
        </div>
      </div>
    );
  }
  if (resume) {
    return (
      <div className="galerie resume">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {une ? <img src={une} alt="" /> : null}
        <div className="degrade" aria-hidden="true" />
        <div className="carte-resume">
          <span className="surtitre">{metier(salon.trade).label} · {salon.city}</span>
          <TitreDegressif texte={salon.name} as="p" className="nom" />
          {resume.map((r) => <div key={r.label} className="ligne"><span>{r.label}</span><strong>{r.valeur}</strong></div>)}
        </div>
      </div>
    );
  }
  return (
    <div className="galerie">
      <div className={une ? "une" : "une sans-photo"}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {une ? <img src={une} alt={t("Photo de {nom}", { nom: salon.name })} /> : null}
        {salon.photos.length > 1 ? <span className="compteur">1 / {salon.photos.length}</span> : null}
      </div>
      {autres.length ? (
        <div className="vignettes">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {autres.slice(0, 3).map((src) => <img key={src} src={src} alt="" />)}
        </div>
      ) : null}
    </div>
  );
}

/** Créneaux fictifs pour la démo : tous les quarts d'heure de 9:00 à 18:00 sur 10 jours, sauf dimanche et lundi. */
function creneauxDemo(salon: SalonData, membre: string | null): CreneauBrut[] {
  const out: CreneauBrut[] = [];
  const base = new Date();
  const ids = membre ? [membre] : salon.members.map((x) => x.id);
  const enMin = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
  for (let j = 0; j < 12; j++) {
    const d = new Date(base.getTime() + j * 86400000);
    const jour = parisDay(d);
    const wd = new Date(`${jour}T12:00:00Z`).getUTCDay();
    // Les horaires du salon (démo de l'inscription) ; sinon mar.-sam. 9:00-18:00.
    const plages = salon.hours.length ? salon.hours.filter((h) => h.weekday === wd).map((h) => [enMin(h.starts), enMin(h.ends)])
      : wd === 0 || wd === 1 ? [] : [[9 * 60, 18 * 60]];
    for (const [debut, fin] of plages) for (let min = debut; min + 15 <= fin; min += 15) {
      if ((min / 15 + j) % 3 === 0) continue; // quelques trous, comme un vrai agenda
      const hh = `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
      const quand = new Date(`${jour}T${hh}:00+01:00`);
      if (quand.getTime() < Date.now() + 3600000) continue;
      ids.forEach((id, k) => { if ((min / 15 + k) % 4 !== 0) out.push({ starts_at: quand.toISOString(), member_id: id }); });
    }
  }
  return out;
}
