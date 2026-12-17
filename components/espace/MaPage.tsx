"use client";
import { useEffect, useState } from "react";
import QRCode from "qrcode";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { addDays, parisDay } from "@/lib/time";
import { jourCourtIso } from "@/lib/espace/format";
import { useEspace } from "./Contexte";

const PERIODES = [{ cle: 0, label: "Aujourd'hui" }, { cle: 6, label: "7 j" }, { cle: 29, label: "30 j" }];

/** Ma page : lien à partager, affiche QR du comptoir, visites et réservations. */
export function MaPage() {
  const { ctx, api } = useEspace();
  const [origine, setOrigine] = useState("");
  const [qr, setQr] = useState("");
  const [copie, setCopie] = useState(false);
  const [periode, setPeriode] = useState(6);
  const [stats, setStats] = useState<{ vues: number; reservations: number } | null>(null);
  const [dates, setDates] = useState<{ du: string; au: string } | null>(null);
  const perso = !ctx.gerant;
  const chemin = `/${ctx.salon.slug}${perso ? `/${ctx.moi.slug}` : ""}`;
  const lien = `${origine}${chemin}`;
  const affiche = lien.replace(/^https?:\/\//, "");
  const auj = parisDay(new Date());

  useEffect(() => { setOrigine(window.location.origin); }, []);
  useEffect(() => {
    if (!origine) return;
    QRCode.toDataURL(lien, { margin: 1, width: 480, color: { dark: "#0f0f10", light: "#ffffff" } }).then(setQr).catch(() => setQr(""));
  }, [lien, origine]);
  useEffect(() => {
    setStats(null);
    const du = dates ? dates.du : addDays(auj, -periode);
    const au = dates ? dates.au : auj;
    api.stats(du, au, perso ? ctx.moi.id : null).then(setStats).catch(() => setStats({ vues: 0, reservations: 0 }));
  }, [api, auj, periode, perso, ctx.moi.id, dates]);

  async function copier() {
    try { await navigator.clipboard.writeText(lien); setCopie(true); setTimeout(() => setCopie(false), 2000); } catch { /* rien */ }
  }
  async function partager() {
    if (navigator.share) { try { await navigator.share({ title: ctx.salon.name, url: lien }); } catch { /* annulé */ } }
    else copier();
  }
  const message = encodeURIComponent(`Réservez votre prochain rendez-vous chez ${ctx.salon.name}${perso ? ` avec ${ctx.moi.first_name}` : ""} : ${lien}`);

  const enLigne = ctx.salon.status === "published";
  const du = dates ? dates.du : addDays(auj, -periode);
  const au = dates ? dates.au : auj;
  return (
    <div className="es-page">
      <div className="es-entete">
        <div className="textes">
          <span className="date">{enLigne ? "En ligne" : "Hors ligne"}</span>
          <TitreDegressif texte="Ma page" className="es-titre" />
        </div>
      </div>

      <div className="es-tableau-2">
        <div className="es-colonne">
          <div className="gp-lien es">
            <span>{affiche}</span>
            <button type="button" onClick={copier}>{copie ? "Copié" : "Copier"}</button>
          </div>
          {perso ? <p className="es-vide">Votre lien perso : vos clients réservent directement avec vous.</p> : null}

          <div className="es-qr">
            {qr ? <img src={qr} alt={`QR code de ${affiche}`} width={126} height={126} /> : <div style={{ width: 126, height: 126 }} />}
            <div className="txt">
              <strong>{perso ? "Votre QR code" : "Affiche du comptoir"}</strong>
              <span>{perso ? "À montrer en fin de coupe ou à mettre en story." : "Vos clients scannent et réservent."}</span>
              <span className="boutons">
                {perso ? <button type="button" onClick={partager}>Partager</button> : <button type="button" onClick={() => window.print()}>Imprimer</button>}
                {qr ? <a href={qr} download={`qr-${ctx.salon.slug}.png`}>Télécharger</a> : null}
              </span>
            </div>
          </div>
        </div>

        <div className="es-colonne">
          <div className="es-periodes" role="tablist" aria-label="Période">
            {PERIODES.map((p) => <button key={p.cle} role="tab" aria-selected={!dates && periode === p.cle} onClick={() => { setDates(null); setPeriode(p.cle); }}>{p.label}</button>)}
            <button role="tab" aria-selected={Boolean(dates)} onClick={() => setDates({ du: addDays(auj, -periode), au: auj })}>
              <svg width="12" height="12" viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15" rx="3" fill="none" stroke="currentColor" strokeWidth="2" /><path d="M3.5 10h17M8 3v4M16 3v4" stroke="currentColor" strokeWidth="2" strokeLinecap="round" /></svg>Dates
            </button>
          </div>
          {dates ? (
            <div className="es-dates">
              <label>Du <input type="date" value={dates.du} max={dates.au} onChange={(e) => e.target.value && setDates({ ...dates, du: e.target.value })} /></label>
              <label>au <input type="date" value={dates.au} min={dates.du} max={auj} onChange={(e) => e.target.value && setDates({ ...dates, au: e.target.value })} /></label>
            </div>
          ) : (
            <span className="es-periode-texte">{periode === 0 ? "Aujourd'hui" : `Du ${jourCourtIso(new Date(du + "T12:00:00Z"))} au ${jourCourtIso(new Date(au + "T12:00:00Z"))}`}</span>
          )}
          <div className="es-chiffres">
            <div><strong>{stats ? stats.vues : "–"}</strong><span>visites {perso ? "de votre lien" : "de la page"}</span></div>
            <div><strong>{stats ? stats.reservations : "–"}</strong><span>réservations {perso ? "avec vous" : "en ligne"}</span></div>
          </div>

          <div className="es-liste liens">
            {!perso ? (
              <a href="https://business.google.com/" target="_blank" rel="noreferrer">
                <span><strong>Fiche Google</strong><span>Ajoutez ce lien comme « Prendre RDV »</span></span>{CHEVRON}
              </a>
            ) : null}
            <button type="button" onClick={copier}>
              <span><strong>Instagram</strong><span>{copie ? "Lien copié" : "Lien à mettre dans la bio"}</span></span>{CHEVRON}
            </button>
            <a href={`https://wa.me/?text=${message}`} target="_blank" rel="noreferrer">
              <span><strong>WhatsApp</strong><span>Envoyer à vos clients</span></span>{CHEVRON}
            </a>
            <a href={chemin} target="_blank" rel="noreferrer">
              <span><strong>Voir ma page</strong><span>Comme vos clients la voient</span></span>{CHEVRON}
            </a>
          </div>
        </div>
      </div>

      {/* Affiche imprimable (visible seulement à l'impression) */}
      <div className="affiche-impression" aria-hidden="true">
        <p className="titre-xl">{ctx.salon.name}</p>
        <p className="titre-m">Réservez en ligne</p>
        {qr ? <img src={qr} alt="" width={360} height={360} /> : null}
        <p className="titre-s">{affiche}</p>
        <p className="texte">Scannez avec l&apos;appareil photo de votre téléphone.</p>
      </div>
    </div>
  );
}

const CHEVRON = <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true" style={{ flex: "none" }}><path d="M9 6l6 6-6 6" fill="none" stroke="#5F6064" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;
