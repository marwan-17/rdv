"use client";
import { useCallback, useEffect, useState } from "react";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { addDays, parisDay, weekday } from "@/lib/time";
import type { Rdv } from "@/lib/espace/types";
import { dans, heure, jourCourtIso, jourLong, nomClient } from "@/lib/espace/format";
import { useEspace } from "./Contexte";
import { FicheRdv, Planifier } from "./FicheRdv";

/** Accueil : le prochain client et la journée en un coup d'œil. */
export function Accueil() {
  const { ctx, api, lien } = useEspace();
  const [rdv, setRdv] = useState<Rdv[] | null>(null);
  const [ouvert, setOuvert] = useState<Rdv | null>(null);
  const [planifier, setPlanifier] = useState(false);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const auj = parisDay(new Date(maintenant));
  const finSemaine = addDays(auj, (7 - weekday(auj)) % 7); // jusqu'à dimanche

  const charger = useCallback(() => {
    api.rdvEntre(auj, addDays(finSemaine, finSemaine === auj ? 7 : 0)).then(setRdv).catch(() => setRdv([]));
  }, [api, auj, finSemaine]);
  useEffect(() => { charger(); }, [charger]);
  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60000); return () => clearInterval(t); }, []);

  const actifs = (rdv ?? []).filter((r) => r.status !== "cancelled");
  const duJour = actifs.filter((r) => parisDay(new Date(r.starts_at)) === auj);
  const demain = actifs.filter((r) => parisDay(new Date(r.starts_at)) === addDays(auj, 1)).length;
  const semaine = actifs.filter((r) => parisDay(new Date(r.starts_at)) <= finSemaine).length;
  const aVenir = actifs.filter((r) => new Date(r.ends_at).getTime() > maintenant && r.status === "confirmed");
  const prochain = aVenir[0];
  const ensuite = aVenir.slice(1, 4);
  const membre = (id: string) => ctx.membres.find((m) => m.id === id);

  return (
    <div className="es-accueil">
      <div className="es-entete">
        <div className="textes">
          <span className="date">{cap(jourLong(new Date(maintenant)))}</span>
          <TitreDegressif texte={`Bonjour ${ctx.moi.first_name}.`} className="es-titre" />
        </div>
        <button type="button" className="es-rond" onClick={() => setPlanifier(true)} aria-label="Planifier un rendez-vous">
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </div>

      {ctx.gerant && ctx.abonnement && ctx.abonnement.etat !== "ok" && ctx.abonnement.status !== "offert" ? (
        <a className="message erreur" href={lien("reglages/abonnement")} style={{ textDecoration: "none" }}>
          {ctx.abonnement.etat === "relance" ? "Le dernier paiement n'est pas passé. Mettez à jour votre carte avant la fermeture des réservations. ›"
            : "Réservation en ligne fermée : abonnement à régler. Vos rendez-vous restent visibles ici. ›"}
        </a>
      ) : null}

      <div className="es-tableau">
        <div className="es-colonne">
          <div className="es-noire">
            <div className="haut"><span>Aujourd&apos;hui</span><span>{jourCourtIso(new Date(maintenant))}</span></div>
            <div className="nombre"><strong>{rdv ? duJour.length : "–"}</strong><span>rendez-vous</span></div>
            {prochain ? (
              <button className="prochain" onClick={() => setOuvert(prochain)}>
                <span className="h">{heure(prochain.starts_at)}</span>
                <span className="qui">
                  <strong>{nomClient(prochain)}</strong>
                  <span>{prochain.service_title}{ctx.gerant && ctx.membres.length > 1 ? ` · avec ${membre(prochain.member_id)?.first_name ?? ""}` : ""}</span>
                </span>
                <span className="dans">{dans(prochain, maintenant)}</span>
              </button>
            ) : rdv ? <p className="vide">Plus de rendez-vous prévu cette semaine.</p> : null}
          </div>
          <div className="es-chiffres">
            <div><strong>{rdv ? demain : "–"}</strong><span>demain</span></div>
            <div><strong>{rdv ? semaine : "–"}</strong><span>cette semaine</span></div>
          </div>
        </div>

        <div className="es-colonne">
          <div className="es-section"><strong>Ensuite</strong><a href={lien("agenda")}>Tout voir</a></div>
          {ensuite.length === 0 && rdv ? <p className="es-vide">Rien d&apos;autre pour le moment.</p> : (
            <div className="es-liste">
              {ensuite.map((r) => (
                <button key={r.id} className="es-rdv" onClick={() => setOuvert(r)}>
                  <span className="h">{heure(r.starts_at)}</span>
                  <span className="qui">
                    <strong>{nomClient(r)}</strong>
                    <span>{r.service_title}{parisDay(new Date(r.starts_at)) !== auj ? ` · ${jourCourtIso(r.starts_at)}` : ""}</span>
                  </span>
                  {ctx.gerant && ctx.membres.length > 1 ? <span className="avatar-mini" aria-label={membre(r.member_id)?.first_name}>{membre(r.member_id)?.first_name[0]}</span> : null}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      <FicheRdv rdv={ouvert} onFermer={() => setOuvert(null)} onChange={charger} />
      <Planifier ouverte={planifier} onFermer={() => setPlanifier(false)} onAjout={charger} />
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
