"use client";
import { useState, type ReactNode } from "react";
import { Icone } from "@/components/ui/Icone";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { fmtPrice } from "@/lib/time";
import { libelleDuree } from "@/lib/metiers";

export type SalonPublic = {
  nom: string;
  metier: string;          // libellé : « Barbier »
  ville: string;
  adresse: string;
  telephone: string;
  photos: string[];
  ouverture: { ouvert: boolean; texte: string };
  reseaux?: { instagram?: string; tiktok?: string; facebook?: string };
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

  return (
    <div className="page-salon" data-apercu={apercu ? "true" : undefined}>
      <div className="photos" aria-label="Photos du salon">
        {salon.photos.length ? (
          <>
            <div className="piste-photos" onScroll={(e) => {
              const el = e.currentTarget;
              setPhoto(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)));
            }}>
              {salon.photos.map((src, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img key={src} src={src} alt={i === 0 ? `Photo de ${salon.nom}` : ""} loading={i === 0 ? "eager" : "lazy"} />
              ))}
            </div>
            {salon.photos.length > 1 ? <span className="compteur-photo">{photo + 1} / {salon.photos.length}</span> : null}
          </>
        ) : (
          <div className="sans-photo" aria-hidden="true"><span>{salon.nom.slice(0, 1).toUpperCase()}</span></div>
        )}
      </div>

      <div className="feuille">
        <div className="pile serree">
          <p className="surtitre" style={{ margin: 0 }}>{salon.metier}{salon.ville ? ` · ${salon.ville}` : ""}</p>
          <TitreDegressif texte={salon.nom} as={apercu ? "p" : "h1"} />
          <p className="legende" style={{ margin: 0, display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
            <span className={`badge ${salon.ouverture.ouvert ? "ouvert" : "ferme"}`}><span className="point" />{salon.ouverture.ouvert ? "Ouvert" : "Fermé"}</span>
            <span>{salon.ouverture.texte}{salon.adresse ? ` · ${salon.adresse}` : ""}</span>
          </p>
        </div>

        <div className="rang" style={{ gap: 8 }}>
          <a className="btn" href={apercu ? undefined : itineraire} target="_blank" rel="noopener" tabIndex={apercu ? -1 : undefined}>
            <span className="contenu"><Icone nom="itineraire" taille={18} /> Itinéraire</span>
          </a>
          {tel ? (
            <a className="btn" href={apercu ? undefined : `tel:${tel}`} tabIndex={apercu ? -1 : undefined}>
              <span className="contenu"><Icone nom="appel" taille={18} /> Appeler</span>
            </a>
          ) : null}
          {salon.reseaux?.instagram ? (
            <a className="icone-reseau" href={apercu ? undefined : salon.reseaux.instagram} target="_blank" rel="noopener" aria-label="Instagram" tabIndex={apercu ? -1 : undefined}>
              <Icone nom="instagram" taille={22} />
            </a>
          ) : null}
        </div>

        <div className="pile serree">
          <h2 className="titre-s" style={{ margin: "8px 0 4px" }}>Choisissez une prestation</h2>
          {prestations.map((p) => (
            <button key={p.id} type="button" className="choix" aria-pressed={choisie === p.id}
              onClick={() => onChoisir?.(p.id)} tabIndex={apercu ? -1 : undefined}>
              <span>
                {p.title}
                <span className="detail">{libelleDuree(p.duration_min)}{p.price_cents != null ? ` · ${fmtPrice(p.price_cents)}` : ""}</span>
              </span>
              <span className="coche" aria-hidden="true">
                <svg width="12" height="12" viewBox="0 0 12 12"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
              </span>
            </button>
          ))}
        </div>
        {pied}
      </div>
    </div>
  );
}
