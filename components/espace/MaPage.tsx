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
    api.stats(addDays(auj, -periode), auj, perso ? ctx.moi.id : null).then(setStats).catch(() => setStats({ vues: 0, reservations: 0 }));
  }, [api, auj, periode, perso, ctx.moi.id]);

  async function copier() {
    try { await navigator.clipboard.writeText(lien); setCopie(true); setTimeout(() => setCopie(false), 2000); } catch { /* rien */ }
  }
  async function partager() {
    if (navigator.share) { try { await navigator.share({ title: ctx.salon.name, url: lien }); } catch { /* annulé */ } }
    else copier();
  }
  const message = encodeURIComponent(`Réservez votre prochain rendez-vous chez ${ctx.salon.name}${perso ? ` avec ${ctx.moi.first_name}` : ""} : ${lien}`);

  return (
    <div className="pile" style={{ gap: 20 }}>
      <div className="pile serree">
        <span className={`badge ${ctx.salon.status === "published" ? "ouvert" : "ferme"}`} style={{ alignSelf: "flex-start" }}>
          <span className="point" />{ctx.salon.status === "published" ? "En ligne" : "Hors ligne"}
        </span>
        <TitreDegressif texte="Ma page" />
      </div>

      <div className="tableau">
        <div className="pile">
          <div className="lien-page">
            <span>{affiche}</span>
            <button className="mini" onClick={copier}>{copie ? "Copié" : "Copier"}</button>
          </div>
          {perso ? <p className="legende" style={{ margin: 0 }}>Votre lien perso : vos clients réservent directement avec vous.</p> : null}

          <div className="carte rang" style={{ flexWrap: "nowrap", alignItems: "center" }}>
            {qr ? <img src={qr} alt={`QR code de ${affiche}`} width={112} height={112} style={{ borderRadius: 12, flex: "none" }} /> : <div style={{ width: 112, height: 112 }} />}
            <div className="pile serree" style={{ flex: 1 }}>
              <span className="titre-s">{perso ? "Votre QR code" : "Affiche du comptoir"}</span>
              <span className="legende">{perso ? "À montrer en fin de coupe ou à mettre en story." : "Vos clients scannent et réservent."}</span>
              <div className="rang" style={{ gap: 8 }}>
                {perso ? <button className="mini" onClick={partager}>Partager</button> : <button className="mini" onClick={() => window.print()}>Imprimer</button>}
                {qr ? <a className="mini" href={qr} download={`qr-${ctx.salon.slug}.png`}>Télécharger</a> : null}
              </div>
            </div>
          </div>

          <a className="btn secondaire bloc" href={chemin} target="_blank" rel="noreferrer">Voir ma page</a>
        </div>

        <div className="pile">
          <div className="carte pile">
            <div className="puces" role="group" aria-label="Période">
              {PERIODES.map((p) => <button key={p.cle} className="puce" aria-pressed={periode === p.cle} onClick={() => setPeriode(p.cle)}>{p.label}</button>)}
            </div>
            <span className="legende">{periode === 0 ? "Aujourd'hui" : `Du ${jourCourtIso(new Date(addDays(auj, -periode) + "T12:00:00Z"))} au ${jourCourtIso(new Date(auj + "T12:00:00Z"))}`}</span>
            <div className="grille-2">
              <div><span className="chiffre titre-l">{stats ? stats.vues : "–"}</span><br /><span className="legende">visites {perso ? "de votre lien" : "de la page"}</span></div>
              <div><span className="chiffre titre-l">{stats ? stats.reservations : "–"}</span><br /><span className="legende">réservations {perso ? "avec vous" : "en ligne"}</span></div>
            </div>
          </div>

          <div className="liste-reglages">
            {!perso ? (
              <a href="https://business.google.com/" target="_blank" rel="noreferrer">
                <span><strong>Fiche Google</strong><span className="legende">Ajoutez ce lien comme « Prendre RDV »</span></span><span aria-hidden="true">›</span>
              </a>
            ) : null}
            <button onClick={copier}>
              <span><strong>Instagram</strong><span className="legende">Lien à mettre dans la bio</span></span><span aria-hidden="true">{copie ? "Copié" : "›"}</span>
            </button>
            <a href={`https://wa.me/?text=${message}`} target="_blank" rel="noreferrer">
              <span><strong>WhatsApp</strong><span className="legende">Envoyer à vos clients</span></span><span aria-hidden="true">›</span>
            </a>
            <a href={`sms:?&body=${message}`}>
              <span><strong>SMS</strong><span className="legende">Depuis votre téléphone</span></span><span aria-hidden="true">›</span>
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
