"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champs";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { PageSalon, type PrestationPublique } from "@/components/salon/PageSalon";
import { ChoixCreneau, type Selection } from "@/components/salon/ChoixCreneau";
import { Etoiles } from "@/components/salon/Etoiles";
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
};

type Etape = "salon" | "creneau" | "coordonnees" | "recap" | "confirme";
type Resultat = { token: string; starts_at: string; member: string; service: string };

const MESSAGES: Record<string, string> = {
  SLOT_TAKEN: "Ce créneau vient d'être pris. Choisissez-en un autre.",
  INVALID_PHONE: "Ce numéro de téléphone ne semble pas valide.",
  INVALID_EMAIL: "Cette adresse e-mail ne semble pas valide.",
  INVALID_NAME: "Indiquez votre prénom.",
  TOO_MANY_BOOKINGS: "Vous avez déjà plusieurs rendez-vous à venir dans ce salon. Gérez-les depuis le lien reçu par e-mail.",
  RATE_LIMITED: "Trop de réservations en ce moment. Réessayez dans quelques minutes ou appelez le salon.",
  BOOKING_CLOSED: "La réservation en ligne est fermée pour le moment. Appelez le salon.",
};

const notifier = (evenement: string, token: string, ancien?: string) =>
  fetch("/api/notifier", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ evenement, token, ancien }), keepalive: true }).catch(() => {});

export function Reservation({ salon, demo = false, membreSlug }: { salon: SalonData; demo?: boolean; membreSlug?: string }) {
  // Lien perso d'un barbier (/salon/prenom) : il est présélectionné.
  const membrePerso = salon.members.find((x) => x.slug === membreSlug)?.id ?? null;
  const [etape, setEtape] = useState<Etape>("salon");
  const [service, setService] = useState<string | null>(null);
  const [prochain, setProchain] = useState<{ jour: string; heure: string } | null | undefined>(undefined);
  const [sel, setSel] = useState<Selection | null>(null);
  const [client, setClient] = useState({ prenom: "", nom: "", tel: "", email: "" });
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  const [resultat, setResultat] = useState<Resultat | null>(null);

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
  useEffect(() => {
    const avant: Partial<Record<Etape, Etape>> = { creneau: "salon", coordonnees: "creneau", recap: "coordonnees" };
    const f = () => setEtape((e) => avant[e] ?? e);
    window.addEventListener("popstate", f);
    return () => window.removeEventListener("popstate", f);
  }, []);
  function aller(e: Etape) {
    setErreur("");
    if (e !== "confirme") history.pushState({ e }, "");
    setEtape(e);
    window.scrollTo({ top: 0 });
  }

  const membreAffiche = sel ? (sel.membreChoisi ? nomMembre(sel.membreChoisi) : sel.membresLibres.length === 1 ? nomMembre(sel.membresLibres[0]) : "Peu importe") : "";

  async function confirmer() {
    if (!sel || !service) return;
    setOccupe(true); setErreur("");
    if (demo) {
      await new Promise((r) => setTimeout(r, 900));
      setResultat({ token: "demo", starts_at: sel.starts_at, member: sel.membreChoisi ? nomMembre(sel.membreChoisi) : nomMembre(sel.membresLibres[0]), service: prestation!.title });
      setOccupe(false);
      return aller("confirme");
    }
    const { data, error } = await supabaseBrowser().rpc("reserver", {
      p_slug: salon.slug, p_service: service, p_member: sel.membreChoisi, p_starts: sel.starts_at,
      p_first_name: client.prenom, p_last_name: client.nom, p_phone: client.tel, p_email: client.email,
    });
    setOccupe(false);
    if (error || !data) {
      const code = Object.keys(MESSAGES).find((k) => error?.message?.includes(k));
      setErreur(code ? MESSAGES[code] : "La réservation n'a pas abouti. Vérifiez votre connexion et réessayez.");
      if (code === "SLOT_TAKEN") { setSel(null); setEtape("creneau"); }
      return;
    }
    setResultat(data as Resultat);
    notifier("reservation", (data as Resultat).token);
    aller("confirme");
  }

  const fermee = !salon.reservable;
  const telephone = salon.phone.replace(/[^0-9+]/g, "");

  return (
    <div className="page-client ordi">
      <Galerie salon={salon} />
      <div className="colonne-resa">
        {etape === "salon" && (
          <PageSalon
            salon={{ nom: salon.name, metier: m.label, ville: salon.city, adresse: salon.address, telephone: salon.phone, photos: salon.photos, ouverture, reseaux: salon.socials }}
            prestations={salon.services} choisie={service}
            onChoisir={(id) => { setService(id); setSel(null); }}
            pied={fermee ? (
              <div className="message">La réservation en ligne est fermée pour le moment.{telephone ? <> Appelez le salon : <a href={`tel:${telephone}`}>{salon.phone}</a>.</> : null}</div>
            ) : service ? (
              <div className="cl-pied">
                <DoublePilule gauche="Prochain créneau" droite={prochain === undefined ? "…" : prochain ? `${quandRelatif(prochain.jour, aujourdhui)} ${heureAffichee(prochain.heure)}` : "aucun"}>
                  <Bouton bloc onClick={() => aller("creneau")} disabled={prochain === null}>Choisir un créneau</Bouton>
                </DoublePilule>
              </div>
            ) : null}
          />
        )}

        {etape !== "salon" && etape !== "confirme" && (
          <div className="cl-ecran">
            <div className="cl-tete">
              <Retour onClick={() => history.back()} />
              <div className="progression" aria-hidden="true">
                {(["creneau", "coordonnees", "recap"] as Etape[]).map((x) => <span key={x} className={x === etape ? "courant" : ""} />)}
              </div>
            </div>

            {etape === "creneau" && prestation && (
              <div className="cl-corps">
                <TitreDegressif texte={"Quand venez-vous\u00a0?"} className="cl-titre" />
                <ChoixCreneau membres={membres} membreInitial={membres.some((x) => x.id === membrePerso) ? membrePerso : null} resume={`${prestation.title} · ${libelleDuree(prestation.duration_min)}`}
                  charger={charger} selection={sel} onSelection={setSel} />
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="cl-pied">
                  <DoublePilule gauche={sel ? `${jourCourt(sel.jour)}${membreAffiche ? ` · ${membreAffiche}` : ""}` : "Choisissez un horaire"} droite={sel ? heureAffichee(sel.heure) : undefined}>
                    <Bouton bloc disabled={!sel} onClick={() => aller("coordonnees")}>Continuer</Bouton>
                  </DoublePilule>
                </div>
              </div>
            )}

            {etape === "coordonnees" && sel && (
              <form className="cl-corps g16" onSubmit={(e) => {
                e.preventDefault();
                if (!client.prenom.trim()) return setErreur("Indiquez votre prénom.");
                if (client.tel.replace(/\D/g, "").length < 9) return setErreur("Indiquez un numéro de téléphone complet.");
                if (client.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email.trim())) return setErreur("Cette adresse e-mail ne semble pas valide.");
                aller("recap");
              }}>
                <TitreDegressif texte="Vos coordonnées" className="cl-titre" />
                <div className="grille-2">
                  <Champ label="Prénom" value={client.prenom} onChange={(e) => setClient({ ...client, prenom: e.target.value })} autoComplete="given-name" required maxLength={60} />
                  <Champ label="Nom" value={client.nom} onChange={(e) => setClient({ ...client, nom: e.target.value })} autoComplete="family-name" maxLength={60} />
                </div>
                <Champ label="Téléphone" type="tel" inputMode="tel" value={client.tel} onChange={(e) => setClient({ ...client, tel: e.target.value })} autoComplete="tel" required />
                <Champ label="E-mail (pour la confirmation)" type="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} autoComplete="email" />
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="cl-pied">
                  <DoublePilule gauche={`${jourCourt(sel.jour)} · ${heureAffichee(sel.heure)}`} droite={membreAffiche}>
                    <Bouton type="submit" bloc>Continuer</Bouton>
                  </DoublePilule>
                </div>
              </form>
            )}

            {etape === "recap" && sel && prestation && (
              <div className="cl-corps">
                <TitreDegressif texte={"On vérifie\u00a0?"} className="cl-titre" />
                <dl className="cl-recap">
                  <div className="quand">
                    <span className="heure">{heureAffichee(sel.heure)}</span>
                    <span className="date">{dateDeuxLignes(sel.starts_at)}</span>
                  </div>
                  <div className="ligne"><dt>Prestation</dt><dd>{prestation.title}, {libelleDuree(prestation.duration_min)}</dd></div>
                  <div className="ligne"><dt>Lieu</dt><dd>{salon.name}{salon.address ? `, ${salon.address}` : ""}</dd></div>
                  <div className="ligne"><dt>Avec</dt><dd>{membreAffiche}</dd></div>
                  <div className="ligne"><dt>Au nom de</dt><dd>{`${client.prenom} ${client.nom}`.trim()}</dd></div>
                </dl>
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="cl-pied">
                  <DoublePilule gauche="Tout est bon ?" droite="1 dernier geste">
                    <Bouton bloc onClick={confirmer} disabled={occupe}>{occupe ? "Réservation…" : "Confirmer le rendez-vous"}</Bouton>
                  </DoublePilule>
                </div>
              </div>
            )}
          </div>
        )}

        {etape === "confirme" && resultat && (
          <div className="cl-ecran">
            <div className="cl-confirme">
              <Illustration />
              <TitreDegressif texte="C'est réservé." anime className="cl-titre" />
              <p className="quoi">{capitaliser(fmtDayLong(resultat.starts_at))} à {heureAffichee(parisTime(new Date(resultat.starts_at)))} avec {resultat.member}<br />{salon.name}{salon.address ? `, ${salon.address}` : ""}</p>
              {client.email ? <p className="cl-libelle">Confirmation envoyée à {client.email}</p> : null}
              <Etoiles nom={salon.name} avis={salon.google_review_url} instagram={salon.socials?.instagram} />
            </div>
            <div className="cl-pied">
              <a className="btn bloc" href={demo ? "#" : `/rdv/${resultat.token}/agenda.ics`}>Ajouter à mon agenda</a>
              <div className="duo">
                <a className="btn" target="_blank" rel="noopener"
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${salon.name} ${salon.address} ${salon.city}`)}`}>Itinéraire</a>
                <a className="btn" href={demo ? "#" : `/rdv/${resultat.token}`}>Modifier ou annuler</a>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

/** « mardi » / « 16 décembre » sous la grande heure du récapitulatif. */
function dateDeuxLignes(iso: string) {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Paris", ...o }).format(new Date(iso));
  return <>{f({ weekday: "long" })}<br />{f({ day: "numeric", month: "long" })}</>;
}

/** Illustration de la confirmation (maquette client écran 5). */
function Illustration() {
  return <div aria-hidden="true" style={{ width: 150, lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: ILLU }} />;
}
const ILLU = `<svg width="150" height="150" viewBox="0 0 210 230" aria-hidden="true" style="fill: #ffffff"><defs><linearGradient id="c1" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA3C2"></stop><stop offset=".45" stop-color="#FFE2EC"></stop><stop offset="1" stop-color="#E4E4E8"></stop></linearGradient></defs><ellipse cx="105" cy="200" rx="92" ry="22" fill="#0F0F10"></ellipse><ellipse cx="105" cy="193" rx="92" ry="22" fill="#FAFAF9" stroke="#0F0F10" stroke-width="2"></ellipse><ellipse cx="105" cy="193" rx="74" ry="15" fill="none" stroke="#0F0F10" stroke-width="1.5" stroke-dasharray="2 5"></ellipse><g transform="rotate(-16 105 110)"><rect x="40" y="58" width="132" height="112" rx="14" fill="#0F0F10" transform="translate(7 7)"></rect><rect x="40" y="58" width="132" height="112" rx="14" fill="url(#c1)" stroke="#0F0F10" stroke-width="2"></rect><rect x="40" y="58" width="132" height="26" rx="14" fill="#0F0F10"></rect><g fill="#0F0F10"><circle cx="66" cy="104" r="4"></circle><circle cx="92" cy="104" r="4"></circle><circle cx="118" cy="104" r="4"></circle><circle cx="144" cy="104" r="4"></circle><circle cx="66" cy="128" r="4"></circle><circle cx="144" cy="128" r="4"></circle><circle cx="66" cy="150" r="4"></circle><circle cx="92" cy="150" r="4"></circle></g><circle cx="105" cy="128" r="11" fill="#0F0F10"></circle></g><rect x="132" y="148" width="56" height="10" fill="#0F0F10"></rect><ellipse cx="160" cy="158" rx="28" ry="12" fill="#0F0F10"></ellipse><ellipse cx="160" cy="148" rx="28" ry="12" fill="#FFFFFF" stroke="#0F0F10" stroke-width="2"></ellipse><path d="M149 148l7 5 13-9" fill="none" stroke="#0F0F10" stroke-width="3" stroke-linecap="round"></path><path d="M28 50l3 7 8 1-6 5 2 8-7-4-7 4 2-8-6-5 8-1z" fill="#FFFFFF" stroke="#0F0F10" stroke-width="2" stroke-linejoin="round"></path></svg>`;

function capitaliser(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

/** Ordinateur : grandes photos à gauche (maquette client ordinateur). */
function Galerie({ salon }: { salon: SalonData }) {
  return (
    <div className="galerie" aria-hidden={salon.photos.length ? undefined : true}>
      {salon.photos.length ? salon.photos.slice(0, 5).map((src, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={src} src={src} alt={i === 0 ? `Photo de ${salon.name}` : ""} className={i === 0 ? "grande" : ""} />
      )) : (
        <div className="galerie-vide"><span>{salon.name}</span></div>
      )}
    </div>
  );
}

/** Créneaux fictifs pour la démo : tous les quarts d'heure de 9:00 à 18:00 sur 10 jours, sauf dimanche et lundi. */
function creneauxDemo(salon: SalonData, membre: string | null): CreneauBrut[] {
  const out: CreneauBrut[] = [];
  const base = new Date();
  const ids = membre ? [membre] : salon.members.map((x) => x.id);
  for (let j = 0; j < 12; j++) {
    const d = new Date(base.getTime() + j * 86400000);
    const jour = parisDay(d);
    const wd = new Date(`${jour}T12:00:00Z`).getUTCDay();
    if (wd === 0 || wd === 1) continue;
    for (let min = 9 * 60; min < 18 * 60; min += 15) {
      if ((min / 15 + j) % 3 === 0) continue; // quelques trous, comme un vrai agenda
      const hh = `${String(Math.floor(min / 60)).padStart(2, "0")}:${String(min % 60).padStart(2, "0")}`;
      const t = new Date(`${jour}T${hh}:00+01:00`);
      if (t.getTime() < Date.now() + 3600000) continue;
      ids.forEach((id, k) => { if ((min / 15 + k) % 4 !== 0) out.push({ starts_at: t.toISOString(), member_id: id }); });
    }
  }
  return out;
}
