"use client";
import { locale, t } from "@/lib/i18n";
import { useCallback, useEffect, useState } from "react";
import { useRafraichir } from "./useRafraichir";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { addDays, parisDay, weekday } from "@/lib/time";
import type { Rdv } from "@/lib/espace/types";
import { dans, heure, jourCourtIso, jourLong, nomClient } from "@/lib/espace/format";
import { useEspace } from "./Contexte";
import { FicheRdv, Planifier } from "./FicheRdv";

/** Accueil : le prochain client et la journée en un coup d'œil. */
export function Accueil() {
  const { ctx, api, lien, appli } = useEspace();
  const [rdv, setRdv] = useState<Rdv[] | null>(null);
  const [ouvert, setOuvert] = useState<Rdv | null>(null);
  const [planifier, setPlanifier] = useState(false);
  useEffect(() => {
    const ouvrir = () => setPlanifier(true);
    window.addEventListener("espace:planifier", ouvrir);
    if (window.location.hash === "#planifier") { setPlanifier(true); history.replaceState(null, "", window.location.pathname + window.location.search); }
    return () => window.removeEventListener("espace:planifier", ouvrir);
  }, []);
  const [maintenant, setMaintenant] = useState(() => Date.now());
  const auj = parisDay(new Date(maintenant));
  const finSemaine = addDays(auj, (7 - weekday(auj)) % 7); // jusqu'à dimanche

  const charger = useCallback(() => {
    api.rdvEntre(auj, addDays(finSemaine, finSemaine === auj ? 7 : 0)).then(setRdv).catch(() => setRdv([]));
  }, [api, auj, finSemaine]);
  useEffect(() => { charger(); }, [charger]);
  useRafraichir(charger);
  const [stats, setStats] = useState<{ vues: number; reservations: number } | null>(null);
  useEffect(() => { if (ctx.gerant) api.stats(addDays(auj, -6), auj, null).then(setStats).catch(() => setStats(null)); }, [api, auj, ctx.gerant]);
  useEffect(() => { const t = setInterval(() => setMaintenant(Date.now()), 60000); return () => clearInterval(t); }, []);

  const actifs = (rdv ?? []).filter((r) => r.status !== "cancelled");
  const duJour = actifs.filter((r) => parisDay(new Date(r.starts_at)) === auj);
  const demain = actifs.filter((r) => parisDay(new Date(r.starts_at)) === addDays(auj, 1)).length;
  const semaine = actifs.filter((r) => parisDay(new Date(r.starts_at)) <= finSemaine).length;
  const aVenir = actifs.filter((r) => new Date(r.ends_at).getTime() > maintenant && r.status === "confirmed");
  const prochain = aVenir[0];
  const ensuite = aVenir.slice(1, 6);
  const dernieres = actifs.filter((r) => r.source === "web").sort((x, y) => y.created_at.localeCompare(x.created_at)).slice(0, 5);
  const membre = (id: string) => ctx.membres.find((m) => m.id === id);

  return (
    <div className="es-accueil">
      <div className="es-entete">
        <div className="textes">
          <span className="date">{cap(jourLong(new Date(maintenant)))}</span>
          <TitreDegressif texte={t("Bonjour {prenom}.", { prenom: ctx.moi.first_name })} className="es-titre" />
        </div>
        <button type="button" className="es-rond" onClick={() => setPlanifier(true)} aria-label={t("Planifier un rendez-vous")}>
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
        </button>
      </div>

      {ctx.gerant && ctx.abonnement && ctx.abonnement.etat !== "ok" && ctx.abonnement.status !== "offert" ? (
        appli ? (
          <p className="message erreur" style={{ margin: 0 }}>
            {ctx.abonnement.etat === "relance" ? t("Le dernier paiement n'est pas passé. Mettez à jour votre carte sur go-rdv.app depuis votre navigateur.")
              : t("Réservation en ligne fermée. Rendez-vous sur go-rdv.app depuis votre navigateur. Vos rendez-vous restent visibles ici.")}
          </p>
        ) : (
        <a className="message erreur" href={lien("reglages/abonnement")} style={{ textDecoration: "none" }}>
          {ctx.abonnement.etat === "relance" ? t("Le dernier paiement n'est pas passé. Mettez à jour votre carte avant la fermeture des réservations.") + " ›"
            : t("Réservation en ligne fermée : abonnement à régler. Vos rendez-vous restent visibles ici.") + " ›"}
        </a>
        )
      ) : null}

      <div className="es-tableau">
        <div className="es-haut">
          <div className="es-noire">
            <div className="haut"><span>{t("Aujourd'hui")}</span><span>{jourCourtIso(new Date(maintenant))}</span></div>
            <div className="nombre"><strong>{rdv ? duJour.length : "–"}</strong><span>{t("rendez-vous")}</span></div>
            {prochain ? (
              <button className="prochain" onClick={() => setOuvert(prochain)}>
                <span className="h">{heure(prochain.starts_at)}</span>
                <span className="qui">
                  <strong>{nomClient(prochain)}</strong>
                  <span>{prochain.service_title}{ctx.gerant && ctx.membres.length > 1 ? ` · ${t("avec {nom}", { nom: membre(prochain.member_id)?.first_name ?? "" })}` : ""}</span>
                </span>
                <span className="dans">{dans(prochain, maintenant)}</span>
              </button>
            ) : rdv ? <p className="vide">{t("Plus de rendez-vous prévu cette semaine.")}</p> : null}
          </div>
          <div className="es-chiffres">
            <div><strong>{rdv ? demain : "–"}</strong><span>{t("demain")}</span></div>
            <div><strong>{rdv ? semaine : "–"}</strong><span>{t("cette semaine")}</span></div>
            {ctx.gerant ? <>
              <div className="es-ordi"><strong>{stats ? stats.vues : "–"}</strong><span>{t("visites de la page · 7 j")}</span></div>
              <div className="es-ordi"><strong>{stats ? stats.reservations : "–"}</strong><span>{t("réservations en ligne · 7 j")}</span></div>
            </> : null}
          </div>
        </div>

        <div className="es-bas">
          <div className="es-bloc">
            <div className="es-section"><strong>{t("Ensuite")}<span className="es-ordi-inline"> {t("aujourd'hui")}</span></strong><a href={lien("agenda")}>{t("Tout voir")}</a></div>
            {ensuite.length === 0 && rdv ? <p className="es-vide">{t("Rien d'autre pour le moment.")}</p> : (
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
          {ctx.gerant ? (
            <div className="es-bloc es-ordi">
              <div className="es-section"><strong>{t("Dernières réservations")}</strong><span>{t("En ligne")}</span></div>
              {dernieres.length === 0 ? <p className="es-vide">{t("Aucune réservation en ligne cette semaine.")}</p> : (
                <div className="es-liste">
                  {dernieres.map((r) => (
                    <button key={r.id} className="es-rdv" onClick={() => setOuvert(r)}>
                      <span className="h jour">{jourAbrege(r.starts_at)}</span>
                      <span className="qui">
                        <strong>{nomClient(r)}</strong>
                        <span>{r.service_title} · {t("réservé {quand}", { quand: ilYa(r.created_at, maintenant) })}</span>
                      </span>
                      {ctx.membres.length > 1 ? <span className="avatar-mini" aria-label={membre(r.member_id)?.first_name}>{membre(r.member_id)?.first_name[0]}</span> : null}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </div>
      </div>

      <FicheRdv rdv={ouvert} onFermer={() => setOuvert(null)} onChange={charger} />
      <Planifier ouverte={planifier} onFermer={() => setPlanifier(false)} onAjout={charger} />
    </div>
  );
}

const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

function jourAbrege(iso: string) {
  return new Intl.DateTimeFormat(locale(), { weekday: "short", timeZone: "Europe/Paris" }).format(new Date(iso));
}
function ilYa(iso: string, maintenant: number) {
  const min = Math.max(1, Math.round((maintenant - new Date(iso).getTime()) / 60000));
  if (min < 60) return t("il y a {n} min", { n: min });
  const h = Math.round(min / 60);
  if (h < 24) return t("il y a {n} h", { n: h });
  const j = Math.round(h / 24);
  return j > 1 ? t("il y a {n} jours", { n: j }) : t("il y a 1 jour");
}
