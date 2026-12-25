"use client";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";

export type SalonNotif = { id: string; nom: string; ville: string; enLigne: boolean; telGerant: number; telEquipe: number };

const LIENS: [string, string][] = [
  ["/espace", "Accueil de l'espace"], ["/espace/agenda", "Agenda"], ["/espace/page", "Ma page"], ["/espace/reglages", "Réglages"],
];

const champ: React.CSSProperties = { width: "100%", padding: "10px 12px", borderRadius: 12, border: "1px solid var(--perle, #D6D6DA)", font: "inherit", background: "#fff" };

/** Formulaire d'envoi : message, destinataires, aperçu iPhone, test, envoi confirmé en deux temps. */
export function EnvoiNotif({ salons }: { salons: SalonNotif[] }) {
  const router = useRouter();
  const [titre, setTitre] = useState("");
  const [texte, setTexte] = useState("");
  const [lien, setLien] = useState("/espace");
  const [tous, setTous] = useState(true);
  const [choix, setChoix] = useState<Set<string>>(new Set());
  const [qui, setQui] = useState<"gerants" | "equipe">("gerants");
  const [filtre, setFiltre] = useState("");
  const [confirmer, setConfirmer] = useState(false);
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState<{ ok: boolean; t: string } | null>(null);

  const vises = tous ? salons : salons.filter((s) => choix.has(s.id));
  const telephones = vises.reduce((t, s) => t + (qui === "equipe" ? s.telEquipe : s.telGerant), 0);
  const visibles = useMemo(() => salons.filter((s) => `${s.nom} ${s.ville}`.toLowerCase().includes(filtre.toLowerCase())), [salons, filtre]);
  useEffect(() => { setConfirmer(false); }, [titre, texte, lien, tous, choix, qui]);

  const envoyer = async (test: boolean) => {
    setOccupe(true); setMessage(null);
    const r = await fetch("/api/admin/push", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ titre, texte, lien, qui, test, salons: tous ? "tous" : [...choix] }),
    }).then((x) => x.json()).catch(() => ({ erreur: "Réseau indisponible." }));
    setOccupe(false); setConfirmer(false);
    if (r.erreur) { setMessage({ ok: false, t: r.erreur }); return; }
    if (test) setMessage({ ok: r.telephones > 0, t: r.telephones > 0 ? `Test envoyé sur ${r.telephones} téléphone(s).` : "Aucun téléphone sur ton compte admin : ouvre l'appli connectée avec ce compte, ou envoie seulement à ton propre salon." });
    else { setMessage({ ok: true, t: `Envoyé sur ${r.telephones} téléphone(s).` }); setTitre(""); setTexte(""); router.refresh(); }
  };

  const pret = titre.trim() && texte.trim() && vises.length > 0;
  return (
    <div className="grille-admin" style={{ gridTemplateColumns: "minmax(0, 3fr) minmax(260px, 2fr)", alignItems: "start" }}>
      <div className="carte pile" style={{ gap: 14 }}>
        <label className="pile serree"><strong>Titre</strong>
          <input style={champ} maxLength={60} value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Nouveauté sur Go RDV" />
          <span className="legende">{titre.length}/60</span>
        </label>
        <label className="pile serree"><strong>Message</strong>
          <textarea style={{ ...champ, minHeight: 90, resize: "vertical" }} maxLength={180} value={texte} onChange={(e) => setTexte(e.target.value)} placeholder="Vos clients peuvent maintenant…" />
          <span className="legende">{texte.length}/180</span>
        </label>
        <label className="pile serree"><strong>Quand on touche la notification, ouvrir</strong>
          <select style={champ} value={lien} onChange={(e) => setLien(e.target.value)}>{LIENS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select>
        </label>
        <div className="pile serree"><strong>Qui reçoit</strong>
          <div className="rang" style={{ gap: 8, flexWrap: "wrap" }}>
            <button className="puce" aria-pressed={qui === "gerants"} onClick={() => setQui("gerants")}>Gérants seulement</button>
            <button className="puce" aria-pressed={qui === "equipe"} onClick={() => setQui("equipe")}>Toute l&apos;équipe</button>
          </div>
        </div>
        <div className="pile serree"><strong>Salons</strong>
          <div className="rang" style={{ gap: 8, flexWrap: "wrap" }}>
            <button className="puce" aria-pressed={tous} onClick={() => setTous(true)}>Tous les salons ({salons.length})</button>
            <button className="puce" aria-pressed={!tous} onClick={() => setTous(false)}>Choisir{!tous ? ` (${choix.size})` : ""}</button>
          </div>
          {!tous ? (
            <div className="pile serree">
              <input style={champ} placeholder="Chercher un salon ou une ville" value={filtre} onChange={(e) => setFiltre(e.target.value)} />
              <div style={{ maxHeight: 260, overflowY: "auto", border: "1px solid var(--perle, #D6D6DA)", borderRadius: 12, padding: 6 }}>
                {visibles.map((s) => (
                  <label key={s.id} className="rang" style={{ gap: 10, padding: "6px 8px", alignItems: "center", cursor: "pointer" }}>
                    <input type="checkbox" checked={choix.has(s.id)} onChange={(e) => setChoix((c) => { const n = new Set(c); if (e.target.checked) n.add(s.id); else n.delete(s.id); return n; })} />
                    <span style={{ flex: 1 }}>{s.nom}{s.ville ? <span className="legende"> · {s.ville}</span> : null}{!s.enLigne ? <span className="legende"> · brouillon</span> : null}</span>
                    <span className="legende">{qui === "equipe" ? s.telEquipe : s.telGerant} 📱</span>
                  </label>
                ))}
                {visibles.length === 0 ? <p className="legende" style={{ margin: 8 }}>Aucun salon.</p> : null}
              </div>
            </div>
          ) : null}
        </div>
        <div className="rang" style={{ gap: 10, flexWrap: "wrap", alignItems: "center" }}>
          <button className="btn secondaire" disabled={!titre.trim() || !texte.trim() || occupe} onClick={() => void envoyer(true)}><span className="contenu">M&apos;envoyer un test</span></button>
          {confirmer ? (
            <>
              <button className="btn" disabled={occupe} onClick={() => void envoyer(false)}><span className="contenu">Oui, envoyer à {telephones} téléphone{telephones > 1 ? "s" : ""}</span></button>
              <button className="mini sans-bord" onClick={() => setConfirmer(false)}>Annuler</button>
            </>
          ) : (
            <button className="btn" disabled={!pret || occupe || telephones === 0} onClick={() => setConfirmer(true)}><span className="contenu">Envoyer{pret ? ` (${telephones} téléphone${telephones > 1 ? "s" : ""})` : ""}</span></button>
          )}
        </div>
        {message ? <p className={`message ${message.ok ? "" : "erreur"}`} role="status" style={{ margin: 0 }}>{message.t}</p> : null}
      </div>

      <div className="pile serree" style={{ position: "sticky", top: 20 }}>
        <span className="legende">Aperçu sur l&apos;écran verrouillé</span>
        <div style={{ background: "linear-gradient(160deg, #3a3f55, #1c1d24)", borderRadius: 28, padding: "40px 14px 60px" }}>
          <div style={{ background: "rgba(245,245,247,.82)", backdropFilter: "blur(20px)", borderRadius: 18, padding: "11px 13px", display: "flex", gap: 10 }}>
            <img src="/icon.png" alt="" width={38} height={38} style={{ borderRadius: 9, flex: "none", background: "#fff" }} />
            <div style={{ minWidth: 0, flex: 1, fontFamily: "-apple-system, BlinkMacSystemFont, sans-serif", color: "#111" }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: 13 }}><strong>{titre || "Titre de la notification"}</strong><span style={{ opacity: .5 }}>maintenant</span></div>
              <div style={{ fontSize: 13, lineHeight: 1.3, marginTop: 2, display: "-webkit-box", WebkitLineClamp: 4, WebkitBoxOrient: "vertical", overflow: "hidden" }}>{texte || "Votre message s'affiche ici."}</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
