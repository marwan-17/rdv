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
              <div className="pied-collant">
                <DoublePilule gauche="Prochain créneau" droite={prochain === undefined ? "…" : prochain ? `${quandRelatif(prochain.jour, aujourdhui)} ${heureAffichee(prochain.heure)}` : "aucun"}>
                  <Bouton bloc onClick={() => aller("creneau")} disabled={prochain === null}>Choisir un créneau</Bouton>
                </DoublePilule>
              </div>
            ) : null}
          />
        )}

        {etape !== "salon" && (
          <div className="colonne">
            {etape !== "confirme" ? <div><Retour onClick={() => history.back()} /></div> : null}

            {etape === "creneau" && prestation && (
              <>
                <TitreDegressif texte={"Quand venez-vous\u00a0?"} />
                <ChoixCreneau membres={membres} membreInitial={membres.some((x) => x.id === membrePerso) ? membrePerso : null} resume={`${prestation.title} · ${libelleDuree(prestation.duration_min)}`}
                  charger={charger} selection={sel} onSelection={setSel} />
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="pied-collant">
                  <DoublePilule gauche={sel ? `${jourCourt(sel.jour)}${membreAffiche ? ` · ${membreAffiche}` : ""}` : "Choisissez un horaire"} droite={sel ? heureAffichee(sel.heure) : undefined}>
                    <Bouton bloc disabled={!sel} onClick={() => aller("coordonnees")}>Continuer</Bouton>
                  </DoublePilule>
                </div>
              </>
            )}

            {etape === "coordonnees" && sel && (
              <form className="pile" onSubmit={(e) => {
                e.preventDefault();
                if (!client.prenom.trim()) return setErreur("Indiquez votre prénom.");
                if (client.tel.replace(/\D/g, "").length < 9) return setErreur("Indiquez un numéro de téléphone complet.");
                if (client.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(client.email.trim())) return setErreur("Cette adresse e-mail ne semble pas valide.");
                aller("recap");
              }}>
                <TitreDegressif texte="Vos coordonnées" />
                <div className="grille-2">
                  <Champ label="Prénom" value={client.prenom} onChange={(e) => setClient({ ...client, prenom: e.target.value })} autoComplete="given-name" required maxLength={60} />
                  <Champ label="Nom" value={client.nom} onChange={(e) => setClient({ ...client, nom: e.target.value })} autoComplete="family-name" maxLength={60} />
                </div>
                <Champ label="Téléphone" type="tel" inputMode="tel" value={client.tel} onChange={(e) => setClient({ ...client, tel: e.target.value })} autoComplete="tel" required
                  aide="Le salon vous appelle seulement en cas d'imprévu." />
                <Champ label="E-mail (pour la confirmation)" type="email" value={client.email} onChange={(e) => setClient({ ...client, email: e.target.value })} autoComplete="email"
                  aide="Vous y recevrez le lien pour modifier ou annuler." />
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="pied-collant">
                  <DoublePilule gauche={`${jourCourt(sel.jour)} · ${heureAffichee(sel.heure)}`} droite={membreAffiche}>
                    <Bouton type="submit" bloc>Continuer</Bouton>
                  </DoublePilule>
                </div>
              </form>
            )}

            {etape === "recap" && sel && prestation && (
              <>
                <TitreDegressif texte={"On vérifie\u00a0?"} />
                <div className="pile serree">
                  <span className="grande-heure">{heureAffichee(sel.heure)}</span>
                  <span className="titre-s" style={{ fontWeight: 500 }}>{fmtDayLong(sel.starts_at)}</span>
                </div>
                <dl className="recap" style={{ margin: 0 }}>
                  <div><dt>Prestation</dt><dd>{prestation.title}, {libelleDuree(prestation.duration_min)}{prestation.price_cents != null ? ` · ${fmtPrice(prestation.price_cents)}` : ""}</dd></div>
                  <div><dt>Lieu</dt><dd>{salon.name}{salon.address ? `, ${salon.address}` : ""}</dd></div>
                  <div><dt>Avec</dt><dd>{membreAffiche}</dd></div>
                  <div><dt>Au nom de</dt><dd>{`${client.prenom} ${client.nom}`.trim()}</dd></div>
                </dl>
                {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
                <div className="pied-collant">
                  <DoublePilule gauche="Tout est bon ?" droite="1 dernier geste">
                    <Bouton bloc variante="rose" onClick={confirmer} disabled={occupe}>{occupe ? "Réservation…" : "Confirmer le rendez-vous"}</Bouton>
                  </DoublePilule>
                </div>
              </>
            )}

            {etape === "confirme" && resultat && (
              <>
                <TitreDegressif texte="C'est réservé." anime />
                <div className="pile serree">
                  <span className="texte-l" style={{ fontWeight: 500 }}>{capitaliser(fmtDayLong(resultat.starts_at))} à {heureAffichee(parisTime(new Date(resultat.starts_at)))} avec {resultat.member}</span>
                  <span className="secondaire">{salon.name}{salon.address ? `, ${salon.address}` : ""}</span>
                  {client.email ? <span className="legende">Confirmation envoyée à {client.email}</span> : null}
                </div>
                <Etoiles nom={salon.name} avis={salon.google_review_url} instagram={salon.socials?.instagram} />
                <div className="pile serree">
                  <a className="btn secondaire bloc" href={demo ? "#" : `/rdv/${resultat.token}/agenda.ics`}>Ajouter à mon agenda</a>
                  <a className="btn secondaire bloc" target="_blank" rel="noopener"
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${salon.name} ${salon.address} ${salon.city}`)}`}>Itinéraire</a>
                  <a className="btn lien" href={demo ? "#" : `/rdv/${resultat.token}`}>Modifier ou annuler</a>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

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
