"use client";
import { locale, t } from "@/lib/i18n";
import { useCallback, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { Illustration } from "@/components/salon/Illustration";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { ChoixCreneau, type MembrePublic, type Selection } from "@/components/salon/ChoixCreneau";
import { Etoiles } from "@/components/salon/Etoiles";
import { libelleDuree } from "@/lib/metiers";
import { heureAffichee, jourCourt, type CreneauBrut } from "@/lib/creneaux";
import { fmtDayLong, parisDay, parisTime } from "@/lib/time";

export type RdvClient = {
  id: string; status: "confirmed" | "done" | "no_show" | "cancelled"; starts_at: string; ends_at: string;
  service_id: string | null; service: string; price_cents: number | null; duration_min: number;
  member_id: string; member: string; customer: string; email: string | null;
  modifiable_jusqua: string; modifiable: boolean;
  salon: { slug: string; name: string; address: string; city: string; phone: string; trade: string; google_review_url: string | null; socials: { instagram?: string }; booking_days: number };
};

const MESSAGES: Record<string, string> = {
  TOO_LATE: "Il est trop tard pour modifier en ligne. Appelez le salon.",
  SLOT_TAKEN: "Ce créneau vient d'être pris. Choisissez-en un autre.",
  NOT_CONFIRMED: "Ce rendez-vous n'est plus actif.",
  BOOKING_CLOSED: "La réservation en ligne est fermée pour le moment. Appelez le salon.",
};
const message = (e: { message?: string } | null) => {
  const code = Object.keys(MESSAGES).find((k) => e?.message?.includes(k));
  return code ? t(MESSAGES[code]) : t("L'opération n'a pas abouti. Vérifiez votre connexion et réessayez.");
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const notifier = (evenement: string, token: string, ancien?: string) =>
  fetch("/api/notifier", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ evenement, token, ancien }), keepalive: true }).catch(() => {});

export function GestionRdv({ token, rdvInitial, membres, chargerCreneaux }: { token: string; rdvInitial: RdvClient; membres: MembrePublic[]; chargerCreneaux?: (m: string | null) => Promise<CreneauBrut[]> }) {
  const [rdv, setRdv] = useState(rdvInitial);
  const [vue, setVue] = useState<"detail" | "deplacer" | "deplace" | "annule">(rdvInitial.status === "cancelled" ? "annule" : "detail");
  const [confirmerAnnulation, setConfirmerAnnulation] = useState(false);
  const [sel, setSel] = useState<Selection | null>(null);
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);

  const s = rdv.salon;
  const tel = s.phone.replace(/[^0-9+]/g, "");
  const heure = heureAffichee(parisTime(new Date(rdv.starts_at)));
  const jour = fmtDayLong(rdv.starts_at);

  const charger = useCallback(async (membre: string | null): Promise<CreneauBrut[]> => {
    const { data, error } = await supabaseBrowser().rpc("disponibilites", {
      p_slug: s.slug, p_service: rdv.service_id, p_member: membre, p_debut: parisDay(new Date()), p_jours: 14,
    });
    if (error) throw error;
    return (data ?? []) as CreneauBrut[];
  }, [s.slug, rdv.service_id]);

  async function annuler() {
    setOccupe(true); setErreur("");
    const { error } = await supabaseBrowser().rpc("annuler_rdv_client", { p_token: token });
    setOccupe(false);
    setConfirmerAnnulation(false);
    if (error) return setErreur(message(error));
    setRdv({ ...rdv, status: "cancelled", modifiable: false });
    notifier("annulation_client", token);
    setVue("annule");
  }

  async function deplacer() {
    if (!sel) return;
    setOccupe(true); setErreur("");
    const { data, error } = await supabaseBrowser().rpc("deplacer_rdv_client", { p_token: token, p_starts: sel.starts_at, p_member: sel.membreChoisi });
    setOccupe(false);
    if (error || !data) { setErreur(message(error)); if (error?.message?.includes("SLOT_TAKEN")) setSel(null); return; }
    notifier("deplacement_client", token, rdv.starts_at);
    setRdv(data as RdvClient);
    setVue("deplace");
  }

  const entete = (
    <div className="cl-entete-salon">
      <span className="rond" aria-hidden="true">{s.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
      <span>
        <strong>{s.name}</strong>
        <span>{[s.address, s.city].filter(Boolean).join(", ")}</span>
      </span>
    </div>
  );

  const recap = (
    <dl className="cl-recap">
      <div className="quand">
        <span className="heure">{heure}</span>
        <span className="date">{dateDeuxLignes(rdv.starts_at)}</span>
      </div>
      <div className="ligne"><dt>{t("Prestation")}</dt><dd>{rdv.service}, {libelleDuree(rdv.duration_min)}</dd></div>
      <div className="ligne"><dt>{t("Lieu")}</dt><dd>{s.name}{s.address ? `, ${s.address}` : ""}</dd></div>
      <div className="ligne"><dt>{t("Avec")}</dt><dd>{rdv.member}</dd></div>
      <div className="ligne"><dt>{t("Au nom de")}</dt><dd>{rdv.customer}</dd></div>
    </dl>
  );
  const limite = new Date(rdv.modifiable_jusqua);
  const avantH = Math.round((new Date(rdv.starts_at).getTime() - limite.getTime()) / 3600000);

  return (
    <main className="cl-ecran">
      {vue === "detail" && (
        <>
          <div className="cl-tete">{entete}</div>
          <div className="cl-corps">
            <TitreDegressif texte={t("Votre rendez-vous.")} className="cl-titre" />
            {recap}
            {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
            {rdv.status !== "confirmed" ? (
              <p className="cl-note">{t("Ce rendez-vous est passé. À bientôt chez {nom} !", { nom: s.name })}</p>
            ) : rdv.modifiable ? (
              <p className="cl-note">{HORLOGE}<span>{avantH > 0 ? t("Modifiable en ligne jusqu'à {n} h avant, soit {jour} à {heure}.", { n: avantH, jour: fmtDayLong(rdv.modifiable_jusqua), heure: heureAffichee(parisTime(limite)) }) : t("Modifiable en ligne jusqu'à l'heure du rendez-vous, soit {jour} à {heure}.", { jour: fmtDayLong(rdv.modifiable_jusqua), heure: heureAffichee(parisTime(limite)) })}</span></p>
            ) : (
              <div className="cl-alerte">
                <strong>{avantH > 0 ? t("Votre rendez-vous est dans moins de {n} h.", { n: avantH }) : t("Votre rendez-vous est dans quelques instants.")}</strong>
                <span>{t("Il ne peut plus être changé en ligne. Pour le modifier ou l'annuler, appelez directement le salon.")}</span>
              </div>
            )}
          </div>
          {rdv.status === "confirmed" && rdv.modifiable ? (
            <div className="cl-pied">
              <button type="button" className="cl-lien" onClick={() => setConfirmerAnnulation(true)}>{t("Annuler le rendez-vous")}</button>
              <DoublePilule gauche={t("Un empêchement ?")} droite={t("sans appeler")}>
                <Bouton bloc onClick={() => { setSel(null); setErreur(""); setVue("deplacer"); }}>{t("Changer d'horaire")}</Bouton>
              </DoublePilule>
            </div>
          ) : rdv.status === "confirmed" && tel ? (
            <div className="cl-pied">
              <DoublePilule gauche={s.name} droite={s.phone}><a className="btn bloc" href={`tel:${tel}`}>{t("Appeler le salon")}</a></DoublePilule>
            </div>
          ) : null}
        </>
      )}

      {vue === "deplacer" && (
        <>
          <div className="cl-tete"><Retour onClick={() => setVue("detail")} /></div>
          <div className="cl-corps">
            <TitreDegressif texte={t("Un autre horaire\u00a0?")} className="cl-titre" />
            <span className="cl-puce">{t("Actuel : {jour} à {heure} avec {nom}", { jour: jourCourt(parisDay(new Date(rdv.starts_at))), heure, nom: rdv.member })}</span>
            <ChoixCreneau membres={membres} membreInitial={rdv.member_id} resume={`${rdv.service} · ${libelleDuree(rdv.duration_min)}`}
              charger={chargerCreneaux ?? charger} selection={sel} onSelection={setSel} />
            {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
          </div>
          <div className="cl-pied">
            <DoublePilule gauche={sel ? `${jourCourt(sel.jour)}${sel.membreChoisi ? ` · ${membres.find((m) => m.id === sel.membreChoisi)?.first_name ?? ""}` : ""}` : t("Choisissez un horaire")} droite={sel ? heureAffichee(sel.heure) : undefined}>
              <Bouton bloc disabled={!sel || occupe} onClick={deplacer}>{occupe ? t("Modification…") : t("Confirmer le nouvel horaire")}</Bouton>
            </DoublePilule>
          </div>
        </>
      )}

      {vue === "deplace" && (
        <>
          <div className="cl-confirme">
            <Illustration />
            <TitreDegressif texte={t("C'est modifié.")} anime className="cl-titre" />
            <p className="quoi">{t("{jour} à {heure} avec {nom}", { jour: cap(jour), heure, nom: rdv.member })}<br />{s.name}{s.address ? `, ${s.address}` : ""}</p>
            {rdv.email ? <p className="cl-libelle">{t("Nouvelle confirmation envoyée à {email}", { email: rdv.email })}</p> : null}
            <Etoiles nom={s.name} avis={s.google_review_url} instagram={s.socials?.instagram} />
          </div>
          <div className="cl-pied">
            <a className="btn bloc" href={`/rdv/${token}/agenda.ics`}>{t("Ajouter à mon agenda")}</a>
            <div className="duo">
              <a className="btn" target="_blank" rel="noopener"
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${s.name} ${s.address} ${s.city}`)}`}>{t("Itinéraire")}</a>
              <button type="button" className="btn" onClick={() => setVue("detail")}>{t("Modifier ou annuler")}</button>
            </div>
          </div>
        </>
      )}

      {vue === "annule" && (
        <>
          <div className="cl-tete">{entete}</div>
          <div className="cl-corps">
            <TitreDegressif texte={t("Rendez-vous annulé.")} className="cl-titre" />
            <p className="cl-texte">{t("{jour} à {heure} avec {nom}", { jour: cap(jour), heure, nom: rdv.member })}. {t("Le créneau a été libéré et {salon} est prévenu.", { salon: s.name })}</p>
          </div>
          <div className="cl-pied">
            <DoublePilule gauche={s.name} droite={t("Nouveau rendez-vous")}><a className="btn bloc" href={`/${s.slug}`}>{t("Reprendre rendez-vous")}</a></DoublePilule>
          </div>
        </>
      )}

      {confirmerAnnulation ? (
        <div className="cl-voile" onMouseDown={(e) => { if (e.target === e.currentTarget) setConfirmerAnnulation(false); }}>
          <div className="cl-feuille" role="dialog" aria-modal="true" aria-label={t("Annuler ce rendez-vous ?")}>
            <span className="poignee" aria-hidden="true" />
            <TitreDegressif texte={t("Annuler ce rendez-vous\u00a0?")} as="h2" className="cl-titre petit" />
            <p className="cl-texte">{t("{jour} à {heure} avec {nom}", { jour: cap(jour), heure, nom: rdv.member })}. {t("Le créneau sera libéré pour un autre client, et {salon} sera prévenu.", { salon: s.name })}</p>
            <div className="double-pilule seul">
              <Bouton bloc onClick={annuler} disabled={occupe}>{occupe ? t("Annulation…") : t("Oui, annuler")}</Bouton>
            </div>
            <button type="button" className="cl-lien simple" onClick={() => setConfirmerAnnulation(false)}>{t("Garder mon rendez-vous")}</button>
          </div>
        </div>
      ) : null}
    </main>
  );
}

const HORLOGE = (
  <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="8.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M12 7.5V12l3 2" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
);

function dateDeuxLignes(iso: string) {
  const f = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale(), { timeZone: "Europe/Paris", ...o }).format(new Date(iso));
  return <>{f({ weekday: "long" })}<br />{f({ day: "numeric", month: "long" })}</>;
}
