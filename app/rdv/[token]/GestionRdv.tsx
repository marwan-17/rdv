"use client";
import { useCallback, useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { Fenetre } from "@/components/ui/Fenetre";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { ChoixCreneau, type MembrePublic, type Selection } from "@/components/salon/ChoixCreneau";
import { Etoiles } from "@/components/salon/Etoiles";
import { libelleDuree } from "@/lib/metiers";
import { heureAffichee, jourCourt, type CreneauBrut } from "@/lib/creneaux";
import { fmtDayLong, fmtPrice, parisDay, parisTime } from "@/lib/time";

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
  return code ? MESSAGES[code] : "L'opération n'a pas abouti. Vérifiez votre connexion et réessayez.";
};
const cap = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const notifier = (evenement: string, token: string, ancien?: string) =>
  fetch("/api/notifier", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ evenement, token, ancien }), keepalive: true }).catch(() => {});

export function GestionRdv({ token, rdvInitial, membres }: { token: string; rdvInitial: RdvClient; membres: MembrePublic[] }) {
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
    <div className="rang" style={{ flexWrap: "nowrap" }}>
      <span className="avatar" aria-hidden="true">{s.name.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase()}</span>
      <span className="pile" style={{ gap: 0 }}>
        <span style={{ fontWeight: 600 }}>{s.name}</span>
        <span className="legende">{[s.address, s.city].filter(Boolean).join(", ")}</span>
      </span>
    </div>
  );

  const recap = (
    <dl className="recap" style={{ margin: 0 }}>
      <div><dt>Prestation</dt><dd>{rdv.service}, {libelleDuree(rdv.duration_min)}{rdv.price_cents != null ? ` · ${fmtPrice(rdv.price_cents)}` : ""}</dd></div>
      <div><dt>Lieu</dt><dd>{s.name}{s.address ? `, ${s.address}` : ""}</dd></div>
      <div><dt>Avec</dt><dd>{rdv.member}</dd></div>
      <div><dt>Au nom de</dt><dd>{rdv.customer}</dd></div>
    </dl>
  );

  return (
    <main className="ecran" style={{ background: "var(--blanc-casse)" }}>
      <div className="colonne">
        {vue === "detail" && (
          <>
            {entete}
            <TitreDegressif texte="Votre rendez-vous." />
            <div className="pile serree">
              <span className="grande-heure">{heure}</span>
              <span className="titre-s" style={{ fontWeight: 500 }}>{jour}</span>
            </div>
            {recap}
            {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
            {rdv.status !== "confirmed" ? (
              <p className="message">Ce rendez-vous est passé. À bientôt chez {s.name} !</p>
            ) : rdv.modifiable ? (
              <>
                <p className="legende" style={{ margin: 0 }}>Modifiable en ligne jusqu&apos;à {heureAffichee(parisTime(new Date(rdv.modifiable_jusqua)))}, le {fmtDayLong(rdv.modifiable_jusqua)}.</p>
                <Bouton variante="secondaire" bloc onClick={() => setConfirmerAnnulation(true)}>Annuler le rendez-vous</Bouton>
                <div className="pied-collant">
                  <DoublePilule gauche="Un empêchement ?" droite="sans appeler">
                    <Bouton bloc onClick={() => { setSel(null); setErreur(""); setVue("deplacer"); }}>Changer d&apos;horaire</Bouton>
                  </DoublePilule>
                </div>
              </>
            ) : (
              <>
                <div className="message">
                  <strong>Votre rendez-vous est bientôt.</strong> Il ne peut plus être changé en ligne. Pour le modifier ou l&apos;annuler, appelez directement le salon.
                </div>
                {tel ? (
                  <DoublePilule gauche={s.name} droite={s.phone}><a className="btn bloc" href={`tel:${tel}`}>Appeler le salon</a></DoublePilule>
                ) : null}
              </>
            )}
          </>
        )}

        {vue === "deplacer" && (
          <>
            <div><Retour onClick={() => setVue("detail")} /></div>
            <TitreDegressif texte={"Un autre horaire\u00a0?"} />
            <p className="secondaire" style={{ margin: 0 }}>Actuel : {jourCourt(parisDay(new Date(rdv.starts_at))).toLowerCase()} à {heure} avec {rdv.member}</p>
            <ChoixCreneau membres={membres} membreInitial={rdv.member_id} resume={`${rdv.service} · ${libelleDuree(rdv.duration_min)}`}
              charger={charger} selection={sel} onSelection={setSel} />
            {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
            <div className="pied-collant">
              <DoublePilule gauche={sel ? `${jourCourt(sel.jour)}${sel.membreChoisi ? ` · ${membres.find((m) => m.id === sel.membreChoisi)?.first_name ?? ""}` : ""}` : "Choisissez un horaire"} droite={sel ? heureAffichee(sel.heure) : undefined}>
                <Bouton bloc variante="rose" disabled={!sel || occupe} onClick={deplacer}>{occupe ? "Modification…" : "Confirmer le nouvel horaire"}</Bouton>
              </DoublePilule>
            </div>
          </>
        )}

        {vue === "deplace" && (
          <>
            <TitreDegressif texte="C'est modifié." anime />
            <div className="pile serree">
              <span className="texte-l" style={{ fontWeight: 500 }}>{cap(jour)} à {heure} avec {rdv.member}</span>
              <span className="secondaire">{s.name}{s.address ? `, ${s.address}` : ""}</span>
              {rdv.email ? <span className="legende">Nouvelle confirmation envoyée à {rdv.email}</span> : null}
            </div>
            <Etoiles nom={s.name} avis={s.google_review_url} instagram={s.socials?.instagram} />
            <div className="pile serree">
              <a className="btn secondaire bloc" href={`/rdv/${token}/agenda.ics`}>Ajouter à mon agenda</a>
              <Bouton variante="lien" onClick={() => setVue("detail")}>Voir mon rendez-vous</Bouton>
            </div>
          </>
        )}

        {vue === "annule" && (
          <>
            {entete}
            <TitreDegressif texte="Rendez-vous annulé." />
            <p className="secondaire" style={{ margin: 0 }}>{cap(jour)} à {heure} avec {rdv.member}. Le créneau a été libéré et le salon est prévenu.</p>
            <DoublePilule gauche={s.name} droite="Nouveau rendez-vous"><a className="btn bloc" href={`/${s.slug}`}>Reprendre rendez-vous</a></DoublePilule>
          </>
        )}
      </div>

      <Fenetre ouverte={confirmerAnnulation} onFermer={() => setConfirmerAnnulation(false)} titre="Annuler ce rendez-vous ?">
        <p className="secondaire" style={{ margin: 0 }}>{cap(jour)} à {heure} avec {rdv.member}. Le créneau sera libéré pour un autre client, et {s.name} sera prévenu.</p>
        <div className="pile serree">
          <Bouton bloc onClick={annuler} disabled={occupe}>{occupe ? "Annulation…" : "Oui, annuler"}</Bouton>
          <Bouton bloc variante="secondaire" onClick={() => setConfirmerAnnulation(false)}>Garder mon rendez-vous</Bouton>
        </div>
      </Fenetre>
    </main>
  );
}
