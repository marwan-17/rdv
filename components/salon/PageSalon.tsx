"use client";
import { useState, type ReactNode } from "react";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { fmtPrice } from "@/lib/time";
import { libelleDuree } from "@/lib/metiers";
import { t } from "@/lib/i18n";

export type SalonPublic = {
  nom: string;
  metier: string;          // libellé : « Barbier »
  ville: string;
  adresse: string;
  telephone: string;
  photos: string[];
  ouverture: { ouvert: boolean; texte: string };
  reseaux?: { instagram?: string; tiktok?: string; facebook?: string; whatsapp?: string };
};
export type PrestationPublique = { id: string; title: string; duration_min: number; price_cents: number | null };

/**
 * Page du salon vue par le client (maquette « Parcours client » écran 1).
 * Photo en haut (carrousel), nom à graisse dégressive, statut, itinéraire et appel,
 * puis la liste des prestations. `pied` = la double pilule du bas (prochain créneau).
 */
export function PageSalon({ salon, prestations, choisie, onChoisir, pied, apercu = false }: {
  salon: SalonPublic;
  prestations: PrestationPublique[];
  choisie?: string | null;
  onChoisir?: (id: string) => void;
  pied?: ReactNode;
  apercu?: boolean;
}) {
  const [photo, setPhoto] = useState(0);
  const lieu = [salon.adresse, salon.ville].filter(Boolean).join(", ");
  const itineraire = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${salon.nom} ${lieu}`)}`;
  const tel = salon.telephone.replace(/[^0-9+]/g, "");

  // WhatsApp : numéro saisi dans les réglages, sinon le téléphone du salon s'il est mobile.
  const numWa = (salon.reseaux?.whatsapp ?? "").replace(/[^0-9+]/g, "") || tel;
  const wa = /^(?:\+33|0033|0)[67]\d{8}$/.test(numWa) ? `https://wa.me/33${numWa.replace(/^(?:\+33|0033|0)/, "")}`
    : /^\+\d{8,15}$/.test(numWa) && salon.reseaux?.whatsapp ? `https://wa.me/${numWa.slice(1)}` : null;
  const reseaux = [
    salon.reseaux?.instagram ? { nom: "Instagram", url: lienReseau(salon.reseaux.instagram, "https://instagram.com/"), svg: RESEAUX.instagram } : null,
    salon.reseaux?.tiktok ? { nom: "TikTok", url: lienReseau(salon.reseaux.tiktok, "https://www.tiktok.com/@"), svg: RESEAUX.tiktok } : null,
    salon.reseaux?.facebook ? { nom: "Facebook", url: lienReseau(salon.reseaux.facebook, "https://www.facebook.com/"), svg: RESEAUX.facebook } : null,
    wa ? { nom: "WhatsApp", url: wa, svg: RESEAUX.whatsapp } : null,
  ].filter(Boolean) as { nom: string; url: string; svg: ReactNode }[];

  return (
    <div className="page-salon" data-apercu={apercu ? "true" : undefined}>
      <div className="photos" role="group" aria-label={t("Photos du salon")}>
        {salon.photos.length ? (
          <>
            <div className="piste-photos" tabIndex={apercu || salon.photos.length < 2 ? undefined : 0} onScroll={(e) => {
              const el = e.currentTarget;
              setPhoto(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
            }}>
              {salon.photos.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt={i === 0 ? t("Photo de {nom}", { nom: salon.nom }) : ""} loading={i === 0 ? "eager" : "lazy"} />
              ))}
            </div>
            {salon.photos.length > 1 ? (
              <>
                <span className="compteur-photo">{photo + 1} / {salon.photos.length}</span>
                <div className="points-photo" aria-hidden="true">{salon.photos.map((_, i) => <span key={i} className={i === photo ? "actif" : ""} />)}</div>
              </>
            ) : null}
          </>
        ) : (
          <div className="sans-photo" aria-hidden="true" />
        )}
      </div>

      <div className="feuille">
        <div className="entete-salon">
          <p className="surtitre" style={{ margin: 0 }}>{salon.metier}{salon.ville ? ` · ${salon.ville}` : ""}</p>
          <TitreDegressif texte={salon.nom} as={apercu ? "p" : "h1"} className="nom-salon" />
          <p className="statut">
            <span className={`badge ${salon.ouverture.ouvert ? "vert" : "rouge"}`}><span className="point" />{salon.ouverture.ouvert ? t("Ouvert") : t("Fermé")}</span>
            <span>{salon.ouverture.texte}{salon.adresse ? ` · ${salon.adresse}` : ""}</span>
          </p>
        </div>

        <div className="actions">
          <a href={apercu ? undefined : itineraire} target="_blank" rel="noopener" tabIndex={apercu ? -1 : undefined}>{t("Itinéraire")}</a>
          {tel ? <a href={apercu ? undefined : `tel:${tel}`} tabIndex={apercu ? -1 : undefined}>{t("Appeler")}</a> : null}
        </div>

        <h2 className="cl-libelle" style={{ fontWeight: 400 }}>{t("Choisissez une prestation")}</h2>
        <div className="liste-prestations">
          {prestations.map((p) => (
            <button key={p.id} type="button" className="choix" aria-pressed={choisie === p.id}
              onClick={() => onChoisir?.(p.id)} tabIndex={apercu ? -1 : undefined}>
              <span>
                {p.title}
                <span className="detail">{libelleDuree(p.duration_min)}{p.price_cents != null ? ` · ${fmtPrice(p.price_cents)}` : ""}</span>
              </span>
              <span className="coche" aria-hidden="true">
                <svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg>
              </span>
            </button>
          ))}
        </div>

        {reseaux.length ? (
          <div className="reseaux">
            {reseaux.map((r) => (
              <a key={r.nom} href={apercu ? undefined : r.url} target="_blank" rel="noopener" aria-label={r.nom} tabIndex={apercu ? -1 : undefined}>{r.svg}</a>
            ))}
          </div>
        ) : null}
        {pied}
      </div>
    </div>
  );
}

const RESEAUX: Record<string, ReactNode> = {
  instagram: <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><rect x="2" y="2" width="20" height="20" rx="6" fill="#0F0F10" /><circle cx="12" cy="12" r="4.3" fill="none" stroke="#FFFFFF" strokeWidth="2" /><circle cx="17.4" cy="6.6" r="1.3" fill="#FFFFFF" /></svg>,
  tiktok: <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0F0F10" d="M13.2 2h3.3c.3 2.6 1.9 4.3 4.5 4.6v3.4c-1.7 0-3.2-.5-4.5-1.4v6.6A6.2 6.2 0 1 1 10.3 9v3.5a2.8 2.8 0 1 0 2.9 2.7z" /></svg>,
  facebook: <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#0F0F10" /><path fill="#FFFFFF" d="M13.3 22.4v-7.6h2.4l.4-3h-2.8V9.9c0-.9.3-1.4 1.5-1.4h1.4V5.8c-.3 0-1.1-.1-2.1-.1-2.1 0-3.5 1.3-3.5 3.6v2.5H8.3v3h2.3v7.4z" /></svg>,
  whatsapp: <svg width="24" height="24" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0F0F10" d="M12 1.8a10.2 10.2 0 0 0-8.8 15.4L1.8 22.2l5.1-1.3A10.2 10.2 0 1 0 12 1.8z" /><path fill="#FFFFFF" d="M8.6 6.9c.3 0 .5 0 .7.5l.9 2.1c.1.3 0 .5-.1.7l-.6.7c-.2.2-.2.4 0 .7.9 1.5 2 2.5 3.5 3.2.3.1.5.1.7-.1l.8-1c.2-.2.4-.3.7-.2l2 1c.3.1.5.3.4.6-.1 1.2-1.1 2.2-2.4 2.3-1 .1-2.3-.3-4.4-1.6-2.1-1.4-3.6-3.6-4-4.8-.4-1.3 0-2.5.9-3.3.3-.4.6-.8.9-.8z" /></svg>,
};

/** Accepte un lien complet ou un simple nom de compte (« maisonfade », « @maisonfade »). */
function lienReseau(v: string, base: string): string {
  const t = v.trim();
  if (/^https?:\/\//i.test(t)) return t;
  if (/^[\w.-]+\.[a-z]{2,}\//i.test(t)) return `https://${t}`;
  return base + t.replace(/^@/, "");
}
