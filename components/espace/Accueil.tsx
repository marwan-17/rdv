"use client";
import { useCallback, useEffect, useState } from "react";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { Bouton } from "@/components/ui/Bouton";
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
    <div className="pile" style={{ gap: 20 }}>
      <div className="pile serree">
        <span className="surtitre">{jourLong(new Date(maintenant))}</span>
        <TitreDegressif texte={`Bonjour ${ctx.moi.first_name}.`} />
      </div>

      {ctx.gerant && ctx.abonnement && ctx.abonnement.etat !== "ok" && ctx.abonnement.status !== "offert" ? (
        <a className="message erreur" href={lien("reglages/abonnement")} style={{ textDecoration: "none" }}>
          {ctx.abonnement.etat === "relance" ? "Le dernier paiement n'est pas passé. Mettez à jour votre carte avant la fermeture des réservations. ›"
            : "Réservation en ligne fermée : abonnement à régler. Vos rendez-vous restent visibles ici. ›"}
        </a>
      ) : null}

      <div className="tableau">
        <div className="pile">
          <div className="carte-noire">
            <div className="rang" style={{ justifyContent: "space-between" }}>
              <span>Aujourd&apos;hui</span><span className="gris-clair">{jourCourtIso(new Date(maintenant))}</span>
            </div>
            <div className="rang" style={{ alignItems: "baseline", gap: 10 }}>
              <span className="chiffre" style={{ fontSize: 72, lineHeight: 1 }}>{rdv ? duJour.length : "–"}</span>
              <span className="gris-clair">rendez-vous</span>
            </div>
            {prochain ? (
              <button className="prochain" onClick={() => setOuvert(prochain)}>
                <span className="chiffre titre-m">{heure(prochain.starts_at)}</span>
                <span className="pile serree" style={{ gap: 0, flex: 1, textAlign: "left" }}>
                  <strong style={{ fontWeight: 500 }}>{nomClient(prochain)}</strong>
                  <span className="legende">{prochain.service_title}{ctx.gerant && ctx.membres.length > 1 ? ` · avec ${membre(prochain.member_id)?.first_name ?? ""}` : ""}</span>
                </span>
                <span className="badge">{dans(prochain, maintenant)}</span>
              </button>
            ) : rdv ? <p className="gris-clair" style={{ margin: 0 }}>Plus de rendez-vous prévu cette semaine.</p> : null}
          </div>
          <div className="grille-2">
            <div className="carte"><span className="chiffre titre-l">{rdv ? demain : "–"}</span> <span className="legende">demain</span></div>
            <div className="carte"><span className="chiffre titre-l">{rdv ? semaine : "–"}</span> <span className="legende">cette semaine</span></div>
          </div>
        </div>

        <div className="pile serree">
          <div className="rang" style={{ justifyContent: "space-between" }}>
            <span className="titre-s">Ensuite</span>
            <a className="legende" href={lien("agenda")}>Tout voir</a>
          </div>
          {ensuite.length === 0 && rdv ? <p className="legende">Rien d&apos;autre pour le moment.</p> : null}
          {ensuite.map((r) => (
            <button key={r.id} className="ligne-rdv" onClick={() => setOuvert(r)}>
              <span className="chiffre heure">{heure(r.starts_at)}</span>
              <span className="pile serree" style={{ gap: 0, flex: 1, minWidth: 0 }}>
                <strong>{nomClient(r)}</strong>
                <span className="legende">{r.service_title}{parisDay(new Date(r.starts_at)) !== auj ? ` · ${jourCourtIso(r.starts_at)}` : ""}</span>
              </span>
              {ctx.gerant && ctx.membres.length > 1 ? <span className="avatar petit" aria-label={membre(r.member_id)?.first_name}>{membre(r.member_id)?.first_name[0]}</span> : null}
            </button>
          ))}
          <Bouton variante="secondaire" bloc onClick={() => setPlanifier(true)}>+ Planifier un rendez-vous</Bouton>
        </div>
      </div>

      <FicheRdv rdv={ouvert} onFermer={() => setOuvert(null)} onChange={charger} />
      <Planifier ouverte={planifier} onFermer={() => setPlanifier(false)} onAjout={charger} />
    </div>
  );
}
