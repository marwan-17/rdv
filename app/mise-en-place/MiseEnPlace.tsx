"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ, Interrupteur } from "@/components/ui/Champs";
import { Choix, Progression } from "@/components/ui/Choix";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { PageSalon } from "@/components/salon/PageSalon";
import {
  METIERS, metier, DUREES, libelleDuree, SEMAINE_TYPE, JOURS, ORDRE_JOURS,
  verifierSemaine, semaineDepuisGoogle, type Semaine,
} from "@/lib/metiers";
import { etatOuverture, semaineDepuisLignes } from "@/lib/ouverture";
import { BRAND } from "@/lib/config";

export type SalonCree = {
  id: string; slug: string; nom: string; trade: string; adresse: string; ville: string; telephone: string; photos: string[];
  prestations: { id: string; title: string; duration_min: number; price_cents: number | null }[];
  heures: { weekday: number; starts: string; ends: string }[];
};

type Etape = "metier" | "fiche" | "infos" | "assemblage" | "horaires" | "prestations" | "equipe" | "alertes" | "creation" | "apercu" | "enligne";
type PrestationSaisie = { cle: string; title: string; duration_min: number; prix: string };
type Membre = { cle: string; first_name: string; me: boolean };
type Brouillon = {
  etape: Etape; trade: string; ficheId: string | null;
  nom: string; adresse: string; cp: string; ville: string; tel: string;
  semaine: Semaine; horairesGoogle: boolean;
  prestations: PrestationSaisie[]; equipe: Membre[];
  alertes: { email: boolean; push: boolean };
};

const CLE_BROUILLON = "mise-en-place-v1";
const GROUPE: Partial<Record<Etape, [string, number]>> = {
  metier: ["Votre salon", 1], fiche: ["Votre salon", 1], infos: ["Votre salon", 1],
  horaires: ["Horaires et prestations", 2], prestations: ["Horaires et prestations", 2], equipe: ["Horaires et prestations", 2],
  alertes: ["Publier", 3], apercu: ["Publier", 3],
};
const PRECEDENTE: Partial<Record<Etape, Etape>> = {
  fiche: "metier", infos: "fiche", horaires: "infos", prestations: "horaires", equipe: "prestations", alertes: "equipe",
};

let compteur = 0;
const nouvelleCle = () => `k${Date.now().toString(36)}${(compteur++).toString(36)}`;

function brouillonInitial(prenom: string): Brouillon {
  return {
    etape: "metier", trade: "barbier", ficheId: null, nom: "", adresse: "", cp: "", ville: "", tel: "",
    semaine: SEMAINE_TYPE, horairesGoogle: false, prestations: [],
    equipe: [{ cle: nouvelleCle(), first_name: prenom, me: true }],
    alertes: { email: true, push: false },
  };
}

function versPrix(s: string): number | null {
  const t = s.replace(/\s|€/g, "").replace(",", ".");
  if (!t) return null;
  const n = Number(t);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}

const MESSAGES: Record<string, string> = {
  ALREADY_OWNER: "Vous avez déjà un salon. Ouvrez votre espace pour le modifier.",
  INVALID_NAME: "Le nom du salon doit faire entre 2 et 80 caractères.",
  NO_SERVICE: "Ajoutez au moins une prestation.",
  NO_HOURS: "Indiquez au moins un jour d'ouverture.",
};

export function MiseEnPlace({ salonCree, prenomCompte, demo = false }: { salonCree: SalonCree | null; prenomCompte: string; site?: string; demo?: boolean }) {
  const router = useRouter();
  const [b, setB] = useState<Brouillon>(() => brouillonInitial(prenomCompte));
  const [cree, setCree] = useState<SalonCree | null>(salonCree);
  const [charge, setCharge] = useState(false);
  const [erreur, setErreur] = useState("");
  const [occupe, setOccupe] = useState(false);
  const titreRef = useRef<HTMLDivElement>(null);
  const cleBrouillon = demo ? `demo-${CLE_BROUILLON}` : CLE_BROUILLON;

  // Brouillon gardé sur l'appareil : on reprend là où on s'était arrêté.
  useEffect(() => {
    if (salonCree) {
      setB((x) => ({ ...x, etape: "apercu" }));
    } else {
      try {
        const brut = localStorage.getItem(cleBrouillon);
        if (brut) {
          const lu = JSON.parse(brut) as Brouillon;
          const etape = (["assemblage", "creation", "apercu", "enligne"] as Etape[]).includes(lu.etape) ? "alertes" : lu.etape;
          setB({ ...brouillonInitial(prenomCompte), ...lu, etape });
        }
      } catch { /* brouillon illisible : on repart de zéro */ }
    }
    setCharge(true);
  }, [salonCree, prenomCompte, cleBrouillon]);
  useEffect(() => {
    if (charge && !cree) localStorage.setItem(cleBrouillon, JSON.stringify(b));
  }, [b, charge, cree, cleBrouillon]);

  // Retour du téléphone = étape précédente.
  useEffect(() => {
    const surRetour = () => {
      const p = PRECEDENTE[b.etape];
      if (p) setB((x) => ({ ...x, etape: p }));
    };
    window.addEventListener("popstate", surRetour);
    return () => window.removeEventListener("popstate", surRetour);
  }, [b.etape]);

  function aller(etape: Etape, maj: Partial<Brouillon> = {}) {
    setErreur("");
    setB((x) => ({ ...x, ...maj, etape }));
    if (PRECEDENTE[etape]) history.pushState({ etape }, "");
    window.scrollTo({ top: 0 });
    setTimeout(() => titreRef.current?.querySelector<HTMLElement>("h1")?.focus(), 50);
  }
  function retour() {
    const p = PRECEDENTE[b.etape];
    if (p) { setErreur(""); setB((x) => ({ ...x, etape: p })); }
  }

  const m = metier(b.trade);
  const groupe = GROUPE[b.etape];

  async function creer() {
    const prestations = b.prestations.map((p) => ({ title: p.title.trim(), duration_min: p.duration_min, price_cents: versPrix(p.prix) }));
    const hours = ORDRE_JOURS.flatMap((j) => b.semaine[j].map((p) => ({ weekday: j, starts: p.starts, ends: p.ends })));
    aller("creation");
    const debut = Date.now();
    const appel = demo
      ? Promise.resolve({ data: { id: "demo", slug: "maison-fade" }, error: null as { message: string } | null })
      : supabaseBrowser().rpc("creer_salon", {
      p: {
        trade: b.trade, name: b.nom.trim(), address: b.adresse, postal_code: b.cp, city: b.ville, phone: b.tel,
        google_place_id: b.ficheId, hours, services: prestations,
        team: b.equipe.filter((x) => x.first_name.trim()).map((x) => ({ first_name: x.first_name.trim(), me: x.me })),
        alerts: b.alertes,
      },
    });
    const { data, error } = await appel;
    // Animation d'au moins 2,4 s : le gérant voit que la page se construit.
    await new Promise((r) => setTimeout(r, Math.max(0, 2400 - (Date.now() - debut))));
    if (error || !data) {
      const code = Object.keys(MESSAGES).find((k) => error?.message?.includes(k));
      setB((x) => ({ ...x, etape: "alertes" }));
      setErreur(code ? MESSAGES[code] : "La création n'a pas abouti. Vérifiez votre connexion et réessayez.");
      return;
    }
    localStorage.removeItem(cleBrouillon);
    const res = data as { id: string; slug: string };
    setCree({
      id: res.id, slug: res.slug, nom: b.nom.trim(), trade: b.trade, adresse: b.adresse, ville: b.ville, telephone: b.tel, photos: [],
      prestations: prestations.map((p, i) => ({ id: String(i), ...p })), heures: hours,
    });
    setB((x) => ({ ...x, etape: "apercu" }));
    if (!demo) router.refresh();
  }

  async function publier() {
    if (!cree) return;
    setOccupe(true);
    setErreur("");
    const { error } = demo ? { error: null } : await supabaseBrowser().rpc("publier_salon", { b: cree.id });
    setOccupe(false);
    if (error) return setErreur("La publication n'a pas abouti. Réessayez dans un instant.");
    aller("enligne");
  }

  if (!charge) return <main className="partage" />;

  const retourVisible = Boolean(PRECEDENTE[b.etape]);
  return (
    <main className="partage">
      <aside className="panneau">
        <p className="surtitre">{BRAND}</p>
        <Panneau etape={b.etape} b={b} cree={cree} />
        <p className="legende" style={{ margin: 0 }}>Sans engagement · Vos réglages restent modifiables à tout moment</p>
      </aside>
      <section className="etape">
        <div className="colonne" ref={titreRef} style={{ paddingBottom: 32 }}>
          {groupe ? <Progression etape={groupe[1]} total={3} /> : null}
          {retourVisible ? <div><Retour onClick={retour} /></div> : null}

          {b.etape === "metier" && (
            <>
              <TitreDegressif texte={"Quel est votre métier\u00a0?"} />
              <p className="secondaire" style={{ margin: 0 }}>On prépare vos prestations et vos réglages selon votre métier.</p>
              <div className="pile serree">
                {METIERS.map((x) => (
                  <Choix key={x.cle} choisi={b.trade === x.cle} onClick={() => {
                    const change = x.cle !== b.trade || b.prestations.length === 0;
                    aller("fiche", {
                      trade: x.cle,
                      prestations: change ? x.prestations.map((p) => ({ cle: nouvelleCle(), title: p.title, duration_min: p.duration_min, prix: p.price_cents == null ? "" : String(p.price_cents / 100).replace(".", ",") })) : b.prestations,
                    });
                  }}>{x.label}</Choix>
                ))}
              </div>
            </>
          )}

          {b.etape === "fiche" && <EtapeFiche b={b} m={m} aller={aller} />}

          {b.etape === "infos" && (
            <form className="pile" onSubmit={(e) => {
              e.preventDefault();
              if (b.nom.trim().length < 2) return setErreur("Indiquez le nom de votre salon.");
              if (b.tel && b.tel.replace(/\D/g, "").length < 9) return setErreur("Ce numéro de téléphone semble incomplet.");
              aller("assemblage");
            }}>
              <TitreDegressif texte={"Tout est juste\u00a0?"} />
              <p className="secondaire" style={{ margin: 0 }}>{b.ficheId ? "Repris de votre fiche Google. Corrigez si besoin." : "Ces informations s'affichent sur votre page."}</p>
              <Champ label="Nom" value={b.nom} onChange={(e) => setB({ ...b, nom: e.target.value })} required maxLength={80} autoComplete="organization" />
              <Champ label="Adresse" value={b.adresse} onChange={(e) => setB({ ...b, adresse: e.target.value })} autoComplete="street-address" />
              <div className="grille-2">
                <Champ label="Code postal" value={b.cp} onChange={(e) => setB({ ...b, cp: e.target.value })} inputMode="numeric" maxLength={5} autoComplete="postal-code" />
                <Champ label="Ville" value={b.ville} onChange={(e) => setB({ ...b, ville: e.target.value })} autoComplete="address-level2" />
              </div>
              <Champ label="Téléphone" value={b.tel} onChange={(e) => setB({ ...b, tel: e.target.value })} type="tel" inputMode="tel" autoComplete="tel" aide="Pour le bouton « Appeler » de votre page." />
              {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
              <DoublePilule gauche="Votre salon" droite="1 sur 3"><Bouton type="submit" bloc>Oui, continuer</Bouton></DoublePilule>
            </form>
          )}

          {b.etape === "assemblage" && (
            <Assemblage titre={"Votre page est en cours de création."} sousTitre="Quelques secondes, on assemble tout pour vous."
              lignes={[b.ficheId ? "Fiche Google importée" : "Informations du salon ajoutées", "Adresse et téléphone ajoutés", `Prestations préparées pour un ${m.membre}`]}
              fin={() => aller("horaires")} />
          )}

          {b.etape === "horaires" && <EtapeHoraires b={b} setB={setB} aller={aller} erreur={erreur} setErreur={setErreur} />}
          {b.etape === "prestations" && <EtapePrestations b={b} setB={setB} m={m} aller={aller} erreur={erreur} setErreur={setErreur} />}
          {b.etape === "equipe" && <EtapeEquipe b={b} setB={setB} m={m} aller={aller} erreur={erreur} setErreur={setErreur} />}

          {b.etape === "alertes" && (
            <>
              <TitreDegressif texte={"Comment vous prévenir\u00a0?"} />
              <p className="secondaire" style={{ margin: 0 }}>À chaque nouveau rendez-vous ou annulation.</p>
              <div className="carte bord pile">
                <Interrupteur label="Par e-mail" detail="Un récapitulatif à chaque réservation" checked={b.alertes.email}
                  onChange={(v) => setB({ ...b, alertes: { ...b.alertes, email: v } })} />
                <Interrupteur label="Sur ce téléphone" detail="Une alerte instantanée, gratuite (bientôt)" checked={b.alertes.push}
                  onChange={(v) => setB({ ...b, alertes: { ...b.alertes, push: v } })} />
              </div>
              {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
              <DoublePilule gauche="Publier" droite="3 sur 3"><Bouton bloc onClick={creer}>Continuer</Bouton></DoublePilule>
            </>
          )}

          {b.etape === "creation" && (
            <Assemblage titre={"Nous améliorons votre page avec vos infos."} sousTitre="Quelques secondes, vos horaires arrivent sur votre page."
              lignes={["Horaires ajoutés", "Créneaux calculés", "Page mise à jour"]} />
          )}

          {b.etape === "apercu" && cree && (
            <>
              <TitreDegressif texte="Voici votre page." />
              <p className="secondaire" style={{ margin: 0 }}>C&apos;est exactement ce que verront vos clients.</p>
              <div className="mobile-seul"><ApercuTelephone salon={cree} /></div>
              {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
              <DoublePilule gauche="Votre page" droite={cree.slug}>
                <Bouton bloc variante="rose" onClick={publier} disabled={occupe}>{occupe ? "Publication…" : "Publier ma page"}</Bouton>
              </DoublePilule>
              <p className="legende" style={{ margin: 0 }}>L&apos;abonnement (19,99 € / mois, 29,99 € dès 4 {m.membres}) sera demandé ici avant la mise en ligne définitive.</p>
            </>
          )}

          {b.etape === "enligne" && cree && <EnLigne salon={cree} />}
        </div>
      </section>
    </main>
  );
}

/* ---------- Panneau de gauche (ordinateur) ---------- */
function Panneau({ etape, b, cree }: { etape: Etape; b: Brouillon; cree: SalonCree | null }) {
  if ((etape === "apercu" || etape === "enligne") && cree) return <ApercuTelephone salon={cree} />;
  const textes: Partial<Record<Etape, string>> = {
    metier: "Votre page de réservation, prête en trois minutes.",
    fiche: "On reprend ce que Google sait déjà de votre salon.",
    infos: "Vos clients vous trouvent, vous appellent, viennent.",
    horaires: "Les créneaux se calculent tout seuls à partir de vos horaires.",
    prestations: "Prix et durées s'affichent clairement pour vos clients.",
    equipe: "Chaque membre a son agenda. Vos clients choisissent avec qui.",
    alertes: "Vous êtes prévenu à chaque rendez-vous, sans rien surveiller.",
  };
  return (
    <div className="pile">
      <p className="titre-l" style={{ maxWidth: 420, margin: 0 }}>{textes[etape] ?? "Encore quelques secondes."}</p>
      {b.nom ? <p className="secondaire" style={{ margin: 0 }}>{b.nom}{b.ville ? ` · ${b.ville}` : ""}</p> : null}
    </div>
  );
}

function ApercuTelephone({ salon }: { salon: SalonCree }) {
  const semaine = semaineDepuisLignes(salon.heures);
  return (
    <div className="telephone" aria-label="Aperçu de votre page sur un téléphone">
      <div className="ecran-tel">
        <PageSalon apercu
          salon={{ nom: salon.nom, metier: metier(salon.trade).label, ville: salon.ville, adresse: salon.adresse, telephone: salon.telephone, photos: salon.photos, ouverture: etatOuverture(semaine) }}
          prestations={salon.prestations} />
      </div>
    </div>
  );
}

/* ---------- Animation « on assemble » ---------- */
function Assemblage({ titre, sousTitre, lignes, fin }: { titre: string; sousTitre: string; lignes: string[]; fin?: () => void }) {
  const [fait, setFait] = useState(0);
  useEffect(() => {
    if (fait < lignes.length) {
      const t = setTimeout(() => setFait((f) => f + 1), 700);
      return () => clearTimeout(t);
    }
    if (fin) { const t = setTimeout(fin, 400); return () => clearTimeout(t); }
  }, [fait, lignes.length, fin]);
  return (
    <div className="pile" aria-live="polite">
      <TitreDegressif texte={titre} />
      <p className="secondaire" style={{ margin: 0 }}>{sousTitre}</p>
      <ul className="etapes-anim" style={{ padding: 0, margin: 0 }}>
        {lignes.map((l, i) => (
          <li key={l} data-fait={i < fait ? "true" : "false"}>
            <span className="rond">{i < fait ? <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" fill="none" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}</span>
            {l}
          </li>
        ))}
      </ul>
    </div>
  );
}

/* ---------- Fiche Google ---------- */
function EtapeFiche({ b, m, aller }: { b: Brouillon; m: ReturnType<typeof metier>; aller: (e: Etape, maj?: Partial<Brouillon>) => void }) {
  const [q, setQ] = useState(b.nom ? `${b.nom} ${b.ville}`.trim() : "");
  const [resultats, setResultats] = useState<{ id: string; nom: string; adresse: string }[]>([]);
  const [dispo, setDispo] = useState<boolean | null>(null);
  const [cherche, setCherche] = useState(false);
  const [erreur, setErreur] = useState("");

  useEffect(() => {
    fetch("/api/fiche-google?verifier=1").then(async (r) => {
      const d = await r.json().catch(() => ({}));
      setDispo(d.disponible !== false);
    }).catch(() => setDispo(false));
  }, []);

  async function chercher(e: React.FormEvent) {
    e.preventDefault();
    if (q.trim().length < 3) return;
    setCherche(true); setErreur("");
    const r = await fetch(`/api/fiche-google?q=${encodeURIComponent(q.trim())}`);
    const d = await r.json().catch(() => ({}));
    setCherche(false);
    if (!r.ok || d.erreur) return setErreur("La recherche Google ne répond pas. Vous pouvez continuer sans fiche.");
    setResultats(d.resultats ?? []);
    if (!d.resultats?.length) setErreur("Aucune fiche trouvée. Essayez avec le nom et la ville, ou continuez sans fiche.");
  }

  async function choisir(id: string) {
    setCherche(true);
    const r = await fetch(`/api/fiche-google?id=${encodeURIComponent(id)}`);
    const d = await r.json().catch(() => ({}));
    setCherche(false);
    const f = d.fiche;
    if (!f) return setErreur("Impossible de lire cette fiche. Continuez sans fiche.");
    const semaine = semaineDepuisGoogle(f.periods);
    aller("infos", {
      ficheId: f.id, nom: f.nom, adresse: f.adresse, cp: f.code_postal, ville: f.ville, tel: f.telephone,
      ...(semaine && !verifierSemaine(semaine) ? { semaine, horairesGoogle: true } : {}),
    });
  }

  const sansFiche = () => aller("infos", { ficheId: null, horairesGoogle: false });

  return (
    <>
      <TitreDegressif texte="Retrouvons votre salon." />
      {dispo === false ? (
        <>
          <p className="secondaire" style={{ margin: 0 }}>Indiquez le nom de votre {m.cle === "barbier" ? "salon" : "établissement"} : vous compléterez l&apos;adresse juste après.</p>
          <form className="pile" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 2) aller("infos", { nom: q.trim(), ficheId: null }); }}>
            <Champ label="Nom du salon" value={q} onChange={(e) => setQ(e.target.value)} autoFocus maxLength={80} />
            <DoublePilule gauche="Votre salon" droite="1 sur 3"><Bouton type="submit" bloc disabled={q.trim().length < 2}>Continuer</Bouton></DoublePilule>
          </form>
        </>
      ) : (
        <>
          <p className="secondaire" style={{ margin: 0 }}>On reprend votre nom, adresse et horaires depuis Google.</p>
          <form onSubmit={chercher} className="pile serree">
            <Champ label="Nom du salon et ville" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Maison Fade Lyon" autoFocus />
            <Bouton type="submit" variante="secondaire" disabled={cherche || q.trim().length < 3}>{cherche ? "Recherche…" : "Rechercher"}</Bouton>
          </form>
          <div className="pile serree">
            {resultats.map((r) => (
              <Choix key={r.id} choisi={false} onClick={() => choisir(r.id)} detail={r.adresse}>{r.nom}</Choix>
            ))}
          </div>
          {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
          <Bouton variante="lien" onClick={sansFiche}>Je n&apos;ai pas de fiche Google</Bouton>
        </>
      )}
    </>
  );
}

/* ---------- Horaires ---------- */
type PropsEtape = {
  b: Brouillon; setB: (b: Brouillon) => void; aller: (e: Etape, maj?: Partial<Brouillon>) => void;
  erreur: string; setErreur: (s: string) => void;
};

function EtapeHoraires({ b, setB, aller, erreur, setErreur }: PropsEtape) {
  function maj(j: number, plages: Semaine[number]) {
    const s = b.semaine.map((x) => [...x]);
    s[j] = plages;
    setB({ ...b, semaine: s });
  }
  return (
    <>
      <TitreDegressif texte={"Vos horaires d'ouverture."} />
      <p className="secondaire" style={{ margin: 0 }}>{b.horairesGoogle ? "Repris de votre fiche Google." : "Ajustez vos jours et heures. Ajoutez une pause si besoin."}</p>
      <div className="carte bord" style={{ padding: "4px 16px" }}>
        {ORDRE_JOURS.map((j) => {
          const plages = b.semaine[j] ?? [];
          return (
            <div key={j} className="jour">
              <span className="nom">{JOURS[j]}</span>
              <div className="plages">
                {plages.length === 0 ? (
                  <div className="plage">
                    <span className="secondaire" style={{ flex: 1 }}>Fermé</span>
                    <button type="button" className="mini" onClick={() => maj(j, [{ starts: "09:00", ends: "19:00" }])}>Ouvrir</button>
                  </div>
                ) : plages.map((p, i) => (
                  <div key={i} className="plage">
                    <input type="time" aria-label={`${JOURS[j]}, début de la plage ${i + 1}`} value={p.starts} step={300}
                      onChange={(e) => maj(j, plages.map((x, k) => k === i ? { ...x, starts: e.target.value } : x))} />
                    <span aria-hidden="true">–</span>
                    <input type="time" aria-label={`${JOURS[j]}, fin de la plage ${i + 1}`} value={p.ends} step={300}
                      onChange={(e) => maj(j, plages.map((x, k) => k === i ? { ...x, ends: e.target.value } : x))} />
                    <button type="button" className="croix" aria-label={plages.length > 1 ? `Supprimer cette plage du ${JOURS[j]}` : `Fermer le ${JOURS[j]}`}
                      onClick={() => maj(j, plages.filter((_, k) => k !== i))}>
                      <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M3 3l8 8M11 3l-8 8" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" /></svg>
                    </button>
                  </div>
                ))}
                {plages.length === 1 ? (
                  <button type="button" className="mini" style={{ alignSelf: "flex-start" }} onClick={() => {
                    const p = plages[0];
                    // Coupe la journée autour de midi (modifiable ensuite).
                    if (p.starts < "12:00" && p.ends > "14:00") maj(j, [{ starts: p.starts, ends: "12:00" }, { starts: "14:00", ends: p.ends }]);
                    else setErreur(`${JOURS[j]} : modifiez les heures, la pause se place entre 12:00 et 14:00.`);
                  }}>+ Pause</button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
      <p className="legende" style={{ margin: 0 }}>Congés et jours fériés : plus tard, dans vos réglages.</p>
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <DoublePilule gauche="Horaires et prestations" droite="2 sur 3">
        <Bouton bloc onClick={() => { const e = verifierSemaine(b.semaine); if (e) return setErreur(e); aller("prestations"); }}>Continuer</Bouton>
      </DoublePilule>
    </>
  );
}

/* ---------- Prestations ---------- */
function EtapePrestations({ b, setB, m, aller, erreur, setErreur }: PropsEtape & { m: ReturnType<typeof metier> }) {
  function maj(cle: string, champ: Partial<PrestationSaisie>) {
    setB({ ...b, prestations: b.prestations.map((p) => p.cle === cle ? { ...p, ...champ } : p) });
  }
  function valider() {
    if (b.prestations.length === 0) return setErreur("Ajoutez au moins une prestation.");
    for (const p of b.prestations) {
      if (!p.title.trim()) return setErreur("Chaque prestation doit avoir un nom.");
      if (Number.isNaN(versPrix(p.prix))) return setErreur(`Prix de « ${p.title} » : un nombre, par exemple 20 ou 22,50.`);
    }
    aller("equipe");
  }
  return (
    <>
      <TitreDegressif texte={"Que proposez-vous\u00a0?"} />
      <p className="secondaire" style={{ margin: 0 }}>Suggestions pour un {m.membre}. Touchez un nom pour le modifier, puis la durée et le prix.</p>
      <div className="pile serree">
        {b.prestations.map((p) => (
          <div key={p.cle} className="prestation">
            <div className="ligne">
              <input aria-label="Nom de la prestation" value={p.title} maxLength={80} onChange={(e) => maj(p.cle, { title: e.target.value })} placeholder="Nom de la prestation" />
              <input className="prix" aria-label={`Prix de ${p.title || "la prestation"} en euros`} inputMode="decimal" value={p.prix} placeholder="Prix €"
                onChange={(e) => maj(p.cle, { prix: e.target.value })} />
            </div>
            <div className="puces" role="group" aria-label={`Durée de ${p.title || "la prestation"}`}>
              {DUREES.map((d) => (
                <button key={d} type="button" className="puce" aria-pressed={p.duration_min === d} onClick={() => maj(p.cle, { duration_min: d })}>{libelleDuree(d)}</button>
              ))}
              {b.prestations.length > 1 ? (
                <button type="button" className="mini sans-bord" onClick={() => setB({ ...b, prestations: b.prestations.filter((x) => x.cle !== p.cle) })}
                  aria-label={`Supprimer ${p.title || "cette prestation"}`}>Supprimer</button>
              ) : null}
            </div>
          </div>
        ))}
        <Bouton variante="secondaire" onClick={() => setB({ ...b, prestations: [...b.prestations, { cle: nouvelleCle(), title: "", duration_min: 30, prix: "" }] })}>
          + Ajouter une prestation
        </Bouton>
      </div>
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <DoublePilule gauche="Horaires et prestations" droite="2 sur 3"><Bouton bloc onClick={valider}>Continuer</Bouton></DoublePilule>
    </>
  );
}

/* ---------- Équipe ---------- */
function EtapeEquipe({ b, setB, m, aller, erreur, setErreur }: PropsEtape & { m: ReturnType<typeof metier> }) {
  const n = b.equipe.filter((x) => x.first_name.trim()).length;
  return (
    <>
      <TitreDegressif texte={m.quiQuestion} />
      <p className="secondaire" style={{ margin: 0 }}>Vos clients pourront choisir leur {m.membre}. Chacun a son agenda, que vous adapterez ensuite à ses propres horaires.</p>
      <div className="pile serree">
        {b.equipe.map((x, i) => (
          <div key={x.cle} className="prestation" style={{ flexDirection: "row", alignItems: "center" }}>
            <span className="avatar" aria-hidden="true">{(x.first_name.trim()[0] ?? "?").toUpperCase()}</span>
            <input aria-label={x.me ? "Votre prénom" : `Prénom du ${m.membre} ${i + 1}`} value={x.first_name} maxLength={60} placeholder={x.me ? "Votre prénom" : "Prénom"}
              onChange={(e) => setB({ ...b, equipe: b.equipe.map((y) => y.cle === x.cle ? { ...y, first_name: e.target.value } : y) })} />
            {x.me ? <span className="legende">moi</span> : (
              <button type="button" className="mini sans-bord" onClick={() => setB({ ...b, equipe: b.equipe.filter((y) => y.cle !== x.cle) })}
                aria-label={`Retirer ${x.first_name || "ce membre"}`}>Retirer</button>
            )}
          </div>
        ))}
        <Bouton variante="secondaire" onClick={() => setB({ ...b, equipe: [...b.equipe, { cle: nouvelleCle(), first_name: "", me: false }] })}>+ Ajouter un {m.membre}</Bouton>
        {!b.equipe.some((x) => x.me) ? (
          <Bouton variante="lien" onClick={() => setB({ ...b, equipe: [{ cle: nouvelleCle(), first_name: "", me: true }, ...b.equipe] })}>Je prends aussi des clients</Bouton>
        ) : null}
      </div>
      {n >= 4 ? <p className="message" style={{ margin: 0 }}>À partir de 4 {m.membres}, c&apos;est l&apos;offre Équipe : 29,99 € / mois.</p> : null}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <DoublePilule gauche="Horaires et prestations" droite="2 sur 3">
        <Bouton bloc onClick={() => { if (n === 0) return setErreur(`Ajoutez au moins une personne qui reçoit les clients.`); aller("alertes"); }}>Continuer</Bouton>
      </DoublePilule>
    </>
  );
}

/* ---------- Page en ligne ---------- */
function EnLigne({ salon }: { salon: SalonCree }) {
  const [copie, setCopie] = useState(false);
  const url = useMemo(() => `${window.location.origin}/${salon.slug}`, [salon.slug]);
  const texte = `Prenez rendez-vous chez ${salon.nom} en ligne : ${url}`;
  return (
    <>
      <TitreDegressif texte="Votre page est en ligne." />
      <div className="lien-page">
        <span>{url.replace(/^https?:\/\//, "")}</span>
        <button type="button" className="mini" onClick={async () => { await navigator.clipboard.writeText(url); setCopie(true); setTimeout(() => setCopie(false), 2000); }}>
          {copie ? "Copié" : "Copier"}
        </button>
      </div>
      <p className="secondaire" style={{ margin: 0 }}>Partagez-la pour recevoir vos premiers rendez-vous :</p>
      <div className="grille-2">
        <a className="btn secondaire" href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noopener">WhatsApp</a>
        <a className="btn secondaire" href={`sms:?&body=${encodeURIComponent(texte)}`}>SMS</a>
        <a className="btn secondaire" href={url} target="_blank" rel="noopener">Voir ma page</a>
        <a className="btn secondaire" href="https://business.google.com/" target="_blank" rel="noopener">Fiche Google</a>
      </div>
      <p className="legende" style={{ margin: 0 }}>Astuce : ajoutez ce lien dans la bio Instagram et comme lien de réservation sur votre fiche Google.</p>
      <DoublePilule gauche="Votre espace" droite="Agenda"><a className="btn bloc" href="/espace">Voir mon agenda</a></DoublePilule>
    </>
  );
}
