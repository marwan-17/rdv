"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { MAX_PHOTOS, photoEnDataUrl } from "@/lib/photos";
import { t, langueCourante, paysDeLaLangue } from "@/lib/i18n";
import { SelecteurLangue } from "@/components/i18n/Langue";
import { useRouter } from "next/navigation";
import { supabaseBrowser } from "@/lib/supabase/client";
import { Bouton, Retour } from "@/components/ui/Bouton";
import { Champ } from "@/components/ui/Champs";
import { Progression } from "@/components/ui/Choix";
import { DoublePilule } from "@/components/ui/DoublePilule";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { PageSalon } from "@/components/salon/PageSalon";
import { Reservation } from "@/app/[slug]/Reservation";
import { EditeurSemaine } from "@/components/espace/EditeurSemaine";
import {
  metiers, metier, DUREES, libelleDuree, SEMAINE_TYPE, JOURS, ORDRE_JOURS,
  verifierSemaine, semaineDepuisGoogle, type Semaine,
} from "@/lib/metiers";
import { etatOuverture, semaineDepuisLignes } from "@/lib/ouverture";
import { Logo } from "@/components/ui/Logo";
import { fmtPrice } from "@/lib/time";
import { quandRelatif, heureAffichee } from "@/lib/creneaux";
import { ILLUSTRATIONS } from "@/components/mise-en-place/illustrations";

export type SalonCree = {
  id: string; slug: string; nom: string; trade: string; adresse: string; ville: string; telephone: string; photos: string[];
  prestations: { id: string; title: string; duration_min: number; price_cents: number | null }[];
  heures: { weekday: number; starts: string; ends: string }[];
};

type Etape = "metier" | "fiche" | "infos" | "assemblage" | "horaires" | "prestations" | "equipe" | "alertes" | "creation" | "apercu" | "paiement" | "enligne";
type PrestationSaisie = { cle: string; title: string; duration_min: number; prix: string; actif?: boolean };
type Membre = { cle: string; first_name: string; me: boolean };
type Brouillon = {
  etape: Etape; trade: string; ficheId: string | null;
  nom: string; adresse: string; cp: string; ville: string; tel: string;
  semaine: Semaine; horairesGoogle: boolean;
  prestations: PrestationSaisie[]; equipe: Membre[];
  alertes: { email: boolean; push: boolean };
  photos?: string[]; // data URL (réduites), envoyées dans le bucket « photos » après la création du salon
};

const CLE_BROUILLON = "mise-en-place-v1";
const GROUPE: Partial<Record<Etape, [string, number]>> = {
  metier: ["Votre salon", 1], fiche: ["Votre salon", 1], infos: ["Votre salon", 1],
  horaires: ["Horaires et prestations", 2], prestations: ["Horaires et prestations", 2], equipe: ["Horaires et prestations", 2],
  alertes: ["Publier", 3], apercu: ["Publier", 3], paiement: ["Publier", 3],
};
const PRECEDENTE: Partial<Record<Etape, Etape>> = {
  fiche: "metier", infos: "fiche", horaires: "infos", prestations: "horaires", equipe: "prestations", alertes: "equipe", paiement: "apercu",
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
  const v = s.replace(/\s|€/g, "").replace(",", ".");
  if (!v) return null;
  const n = Number(v);
  return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) : NaN;
}

const MESSAGES = (): Record<string, string> => ({
  ALREADY_OWNER: t("Vous avez déjà un salon. Ouvrez votre espace pour le modifier."),
  INVALID_NAME: t("Le nom du salon doit faire entre 2 et 80 caractères."),
  NO_SERVICE: t("Ajoutez au moins une prestation."),
  NO_HOURS: t("Indiquez au moins un jour d'ouverture."),
});

export function MiseEnPlace({ salonCree, prenomCompte, demo = false, paiement }: {
  salonCree: SalonCree | null; prenomCompte: string; site?: string; demo?: boolean; paiement?: "attente" | "publie";
}) {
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
      setB((x) => ({ ...x, etape: paiement === "publie" ? "enligne" : paiement === "attente" ? "paiement" : "apercu" }));
      if (paiement === "publie") localStorage.removeItem(cleBrouillon);
    } else {
      try {
        const brut = localStorage.getItem(cleBrouillon);
        if (brut) {
          const lu = JSON.parse(brut) as Brouillon;
          const etape = (["assemblage", "creation", "apercu", "paiement", "enligne"] as Etape[]).includes(lu.etape) ? "alertes" : lu.etape;
          setB({ ...brouillonInitial(prenomCompte), ...lu, etape });
        }
      } catch { /* brouillon illisible : on repart de zéro */ }
    }
    setCharge(true);
  }, [salonCree, prenomCompte, cleBrouillon, paiement]);
  useEffect(() => {
    if (charge && !cree) {
      try { localStorage.setItem(cleBrouillon, JSON.stringify(b)); }
      catch { try { localStorage.setItem(cleBrouillon, JSON.stringify({ ...b, photos: [] })); } catch { /* stockage plein */ } }
    }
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
  const prixAffiche = fmtPrice(b.equipe.filter((x) => x.first_name.trim()).length >= 4 ? 2999 : 1999);

  async function creer() {
    const prestations = b.prestations.filter((p) => p.actif !== false).map((p) => ({ title: p.title.trim(), duration_min: p.duration_min, price_cents: versPrix(p.prix) }));
    const hours = ORDRE_JOURS.flatMap((j) => b.semaine[j].map((p) => ({ weekday: j, starts: p.starts, ends: p.ends })));
    aller("creation");
    const debut = Date.now();
    const appel = demo
      ? Promise.resolve({ data: { id: "demo", slug: "maison-fade" }, error: null as { message: string } | null })
      : supabaseBrowser().rpc("creer_salon", {
      p: {
        trade: b.trade, language: langueCourante(), country: paysDeLaLangue(langueCourante()), name: b.nom.trim(), address: b.adresse, postal_code: b.cp, city: b.ville, phone: b.tel,
        google_place_id: b.ficheId, hours, services: prestations,
        team: b.equipe.filter((x) => x.first_name.trim()).map((x) => ({ first_name: x.first_name.trim(), me: x.me })),
        alerts: b.alertes,
      },
    });
    const { data, error } = await appel;
    // Animation d'au moins 2,4 s : le gérant voit que la page se construit.
    await new Promise((r) => setTimeout(r, Math.max(0, 2400 - (Date.now() - debut))));
    if (error || !data) {
      const code = Object.keys(MESSAGES()).find((k) => error?.message?.includes(k));
      setB((x) => ({ ...x, etape: "alertes" }));
      setErreur(code ? MESSAGES()[code] : t("La création n'a pas abouti. Vérifiez votre connexion et réessayez."));
      return;
    }
    const res = data as { id: string; slug: string };
    const photos = demo ? (b.photos ?? []) : await envoyerPhotos(res.id, b.photos ?? []);
    localStorage.removeItem(cleBrouillon);
    setCree({
      id: res.id, slug: res.slug, nom: b.nom.trim(), trade: b.trade, adresse: b.adresse, ville: b.ville, telephone: b.tel, photos,
      prestations: prestations.map((p, i) => ({ id: String(i), ...p })), heures: hours,
    });
    if (demo) {
      try { sessionStorage.setItem("demo-salon", JSON.stringify({ nom: b.nom.trim(), trade: b.trade, adresse: b.adresse, ville: b.ville, telephone: b.tel, photos, prestations, heures: hours })); }
      catch { /* stockage plein : la démo de page reste générique */ }
    }
    setB((x) => ({ ...x, etape: "apercu" }));
    if (!demo) router.refresh();
  }

  async function publier() {
    if (!cree) return;
    setOccupe(true);
    setErreur("");
    if (!demo) {
      // Abonnement d'abord : Stripe publie la page dès le paiement reçu.
      const r = await fetch("/api/abonnement/checkout", { method: "POST" }).then((x) => x.json()).catch(() => null);
      if (r?.url) { window.location.href = r.url; return; }
      if (!r || (!r.sansStripe && !r.dejaPaye)) { setOccupe(false); return setErreur(t("Le paiement n'a pas pu s'ouvrir. Réessayez dans un instant.")); }
    }
    const { error } = demo ? { error: null } : await supabaseBrowser().rpc("publier_salon", { b: cree.id });
    setOccupe(false);
    if (error) return setErreur(t("La publication n'a pas abouti. Réessayez dans un instant."));
    aller("enligne");
  }

  // Retour de Stripe : on attend que le paiement soit confirmé (quelques secondes), puis la page est en ligne.
  useEffect(() => {
    if (paiement !== "attente") return;
    const t = setInterval(() => router.refresh(), 2500);
    return () => clearInterval(t);
  }, [paiement, router]);

  // « Voici votre page » en noir : le fond du navigateur (haut et bas, barre d'état) passe en noir aussi, sinon bandes blanches.
  useEffect(() => {
    const sombre = b.etape === "apercu";
    if (!sombre) return;
    const html = document.documentElement, avant = html.style.backgroundColor, corps = document.body.style.backgroundColor;
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    const creee = !meta;
    if (!meta) { meta = document.createElement("meta"); meta.name = "theme-color"; document.head.appendChild(meta); }
    const ancien = meta.content;
    html.style.backgroundColor = "#0F0F10"; document.body.style.backgroundColor = "#0F0F10"; meta.content = "#0F0F10";
    return () => {
      html.style.backgroundColor = avant; document.body.style.backgroundColor = corps;
      if (creee) meta!.remove(); else meta!.content = ancien;
    };
  }, [b.etape]);

  if (!charge) return <main className="gp" />;

  const retourVisible = Boolean(PRECEDENTE[b.etape]);
  const sombre = b.etape === "apercu";
  const nbMembres = b.equipe.filter((x) => x.first_name.trim()).length;
  // « Voici votre page » : écran plein noir (maquette 12 bis), téléphone à gauche sur ordinateur, halo rose animé.
  if (sombre && cree) return (
    <main className="gp-noir">
      <div className="gp-noir-marque"><Logo taille={26} /></div>
      <div className="gp-noir-grille">
        <div className="gp-noir-tel">
          <span className="gp-noir-halo" aria-hidden="true" />
          <ApercuTelephone salon={cree} interactif membres={b.equipe.map((x) => x.first_name.trim()).filter(Boolean)} />
        </div>
        <div className="gp-noir-texte">
          <Retour href={demo ? "/design/espace" : "/espace"} label={t("Retour à mon espace")} />
          <TitreDegressif texte={t("Voici votre page.")} className="gp-noir-titre mobile-seul" />
          <TitreDegressif texte={t("Passer à l'étape supérieure et propulser votre business.")} as="p" className="gp-noir-titre ordi-seul" />
          <p className="gp-noir-sous mobile-seul">{t("C'est exactement ce que verront vos clients. Essayez-la\u00a0: tout est cliquable.")}</p>
          <p className="gp-noir-sous ordi-seul">{t("À gauche, votre page telle que vos clients la verront. Essayez-la, puis publiez-la et partagez le lien : les réservations arrivent.")}</p>
          <div className="gp-noir-pied">
            <div className="double-pilule seul rose"><Bouton bloc variante="rose" onClick={() => aller("paiement")}>{t("Je publie ma page")}</Bouton></div>
          </div>
        </div>
      </div>
    </main>
  );
  return (
    <main className={`gp${sombre ? " sombre" : ""}`}>
      <aside className="gp-panneau">
        <Panneau etape={b.etape} b={b} cree={cree} prix={prixAffiche} />
      </aside>
      <section className="gp-etape" ref={titreRef}>
        {groupe || retourVisible || b.etape === "metier" ? (
          <div className="gp-tete">
            {retourVisible ? <Retour onClick={retour} /> : b.etape === "metier" ? <div className="rang gp-tete-ligne" style={{ justifyContent: "space-between" }}><Retour href="/" /><SelecteurLangue /></div> : b.etape === "apercu" ? <Retour href="/espace" label={t("Retour à mon espace")} /> : null}
            {groupe ? <Progression etape={groupe[1]} total={3} /> : null}
          </div>
        ) : null}

        {b.etape === "metier" && (
          <div className="gp-corps">
            <TitreDegressif texte={t("Quel est votre métier\u00a0?")} className="gp-titre" />
            <p className="gp-sous">{t("On prépare vos prestations et vos réglages selon votre métier.")}</p>
            <div className="gp-grille">
              {metiers().map((x) => (
                <button key={x.cle} type="button" className="gp-option" aria-pressed={b.trade === x.cle} onClick={() => {
                  const change = x.cle !== b.trade || b.prestations.length === 0;
                  aller("fiche", {
                    trade: x.cle,
                    prestations: change ? x.prestations.map((p) => ({ cle: nouvelleCle(), title: p.title, duration_min: p.duration_min, prix: p.price_cents == null ? "" : String(p.price_cents / 100).replace(".", ","), actif: true })) : b.prestations,
                  });
                }}>{x.label}{b.trade === x.cle ? COCHE : null}</button>
              ))}
            </div>
          </div>
        )}

        {b.etape === "fiche" && <EtapeFiche b={b} m={m} aller={aller} />}

        {b.etape === "infos" && (
          <form className="gp-corps g12" onSubmit={(e) => {
            e.preventDefault();
            if (b.nom.trim().length < 2) return setErreur(t("Indiquez le nom de votre salon."));
            if (adresseComplete(b).trim().length < 5) return setErreur(t("Indiquez l'adresse de votre salon : vos clients s'en servent pour venir."));
            if (!b.tel.trim()) return setErreur(t("Indiquez le téléphone de votre salon : vos clients s'en servent pour vous appeler."));
            if (b.tel.replace(/\D/g, "").length < 9) return setErreur(t("Ce numéro de téléphone semble incomplet."));
            aller("assemblage");
          }}>
            <TitreDegressif texte={t("Tout est juste\u00a0?")} className="gp-titre" />
            {b.ficheId ? <span className="gp-puce">{t("Repris de votre fiche Google")}</span> : <p className="gp-sous">{t("Ces informations s'affichent sur votre page.")}</p>}
            <PhotosSalon photos={b.photos ?? []} onChange={(photos) => setB((x) => ({ ...x, photos }))} />
            <Champ label={t("Nom")} value={b.nom} onChange={(e) => setB({ ...b, nom: e.target.value })} required maxLength={80} autoComplete="organization" />
            <Champ label={t("Adresse")} value={adresseComplete(b)} placeholder={t("8 rue Mercière, 69002 Lyon")}
              onChange={(e) => setB({ ...b, ...decouperAdresse(e.target.value) })} autoComplete="street-address" />
            <Champ label={t("Téléphone")} value={b.tel} onChange={(e) => setB({ ...b, tel: e.target.value })} type="tel" inputMode="tel" autoComplete="tel" />
            {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
            <div className="cl-pied"><DoublePilule gauche={t("Votre salon")} droite={t("{n} sur {total}", { n: 1, total: 3 })}><Bouton type="submit" bloc>{t("Oui, continuer")}</Bouton></DoublePilule></div>
          </form>
        )}

        {b.etape === "assemblage" && (
          <Assemblage titre={t("Votre page est en cours de création.")} sousTitre={t("Quelques secondes, on assemble tout pour vous.")}
            lignes={[b.ficheId ? t("Fiche Google importée") : t("Informations du salon ajoutées"), t("Adresse et téléphone ajoutés"), t("Prestations préparées pour votre métier")]}
            fin={() => aller("horaires")} />
        )}

        {b.etape === "horaires" && <EtapeHoraires b={b} setB={setB} aller={aller} erreur={erreur} setErreur={setErreur} />}
        {b.etape === "prestations" && <EtapePrestations b={b} setB={setB} m={m} aller={aller} erreur={erreur} setErreur={setErreur} />}
        {b.etape === "equipe" && <EtapeEquipe b={b} setB={setB} m={m} aller={aller} erreur={erreur} setErreur={setErreur} />}

        {b.etape === "alertes" && (
          <div className="gp-corps g12">
            <TitreDegressif texte={t("Comment vous prévenir\u00a0?")} className="gp-titre" />
            <p className="gp-sous">{t("À chaque nouveau rendez-vous ou annulation.")}</p>
            <label className="gp-ligne">
              <span className="texte"><strong><span className="mobile-seul-inline">{t("Sur ce téléphone")}</span><span className="ordi-seul-inline">{t("Sur cet ordinateur")}</span></strong><span>{t("Une alerte instantanée, gratuite")}</span></span>
              <span className="bascule"><input type="checkbox" role="switch" checked={b.alertes.push} onChange={(e) => setB({ ...b, alertes: { ...b.alertes, push: e.target.checked } })} /><span className="piste" aria-hidden="true" /></span>
            </label>
            <label className="gp-ligne">
              <span className="texte"><strong>{t("Par e-mail")}</strong><span>{t("Un récapitulatif à chaque réservation")}</span></span>
              <span className="bascule"><input type="checkbox" role="switch" checked={b.alertes.email} onChange={(e) => setB({ ...b, alertes: { ...b.alertes, email: e.target.checked } })} /><span className="piste" aria-hidden="true" /></span>
            </label>
            {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
            <div className="cl-pied"><DoublePilule gauche={t("Publier")} droite={t("{n} sur {total}", { n: 3, total: 3 })}><Bouton bloc onClick={creer}>{t("Continuer")}</Bouton></DoublePilule></div>
          </div>
        )}

        {b.etape === "creation" && (
          <Assemblage titre={t("Nous améliorons votre page avec vos infos.")} sousTitre={t("Quelques secondes, vos horaires arrivent sur votre page.")}
            lignes={[t("Horaires ajoutés"), t("Créneaux calculés"), t("Page mise à jour")]} />
        )}

        {b.etape === "apercu" && cree && (
          <div className="gp-corps g10">
            <TitreDegressif texte={t("Voici votre page.")} className="gp-titre" />
            <p className="gp-sous petit">{t("C'est exactement ce que verront vos clients.")}</p>
            <ApercuTelephone salon={cree} />
            <div className="cl-pied">
              <div className="double-pilule seul rose"><Bouton bloc variante="rose" onClick={() => aller("paiement")}>{t("Publier ma page")}</Bouton></div>
            </div>
          </div>
        )}

        {b.etape === "paiement" && cree && (
          <div className="gp-corps g12">
            <TitreDegressif texte={t("Activez votre page.")} className="gp-titre" />
            <Offre equipe={nbMembres >= 4} membres={m.membres} />

            <p className="gp-note">{CADENAS}{t("Paiement sécurisé par Stripe. Facture envoyée par e-mail.")}</p>
            <p className="gp-note">{t("TVA non applicable, art. 293 B du CGI.")}</p>
            <p className="gp-note">{t("En payant, vous acceptez les")} <a href="/cgv" target="_blank" rel="noreferrer">{t("conditions générales de vente")}</a>.</p>
            {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
            {paiement === "attente" ? (
              <p className="message" role="status">{t("Paiement reçu. Votre page se met en ligne, cela prend quelques secondes…")}</p>
            ) : (
              <div className="cl-pied">
                <DoublePilule gauche={t("À payer aujourd'hui")} droite={prixAffiche}>
                  <Bouton bloc onClick={publier} disabled={occupe}>{occupe ? t("Ouverture du paiement…") : t("Payer et publier")}</Bouton>
                </DoublePilule>
              </div>
            )}
          </div>
        )}

        {b.etape === "enligne" && cree && <EnLigne salon={cree} prix={prixAffiche} demo={demo} />}
      </section>
    </main>
  );
}

/** Envoie les photos du brouillon dans le dossier du salon et les enregistre sur sa page. Une photo qui échoue est ignorée (ajout possible plus tard dans Réglages). */
async function envoyerPhotos(salonId: string, photos: string[]): Promise<string[]> {
  if (!photos.length) return [];
  const sb = supabaseBrowser();
  const urls: string[] = [];
  for (const p of photos.slice(0, MAX_PHOTOS)) {
    try {
      const blob = await (await fetch(p)).blob();
      const chemin = `${salonId}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.jpg`;
      const { error } = await sb.storage.from("photos").upload(chemin, blob, { contentType: "image/jpeg", upsert: false });
      if (!error) urls.push(sb.storage.from("photos").getPublicUrl(chemin).data.publicUrl);
    } catch { /* photo ignorée */ }
  }
  if (urls.length) await sb.from("businesses").update({ photos: urls }).eq("id", salonId);
  return urls;
}

/** Photos du salon (4 max) : la 1re est la grande photo de la page. */
function PhotosSalon({ photos, onChange }: { photos: string[]; onChange: (p: string[]) => void }) {
  const [envoi, setEnvoi] = useState(false);
  async function ajouter(files: FileList | null) {
    if (!files?.length) return;
    setEnvoi(true);
    const nouvelles: string[] = [];
    for (const f of Array.from(files).slice(0, MAX_PHOTOS - photos.length)) {
      try { nouvelles.push(await photoEnDataUrl(f)); } catch { /* format non lu */ }
    }
    onChange([...photos, ...nouvelles]);
    setEnvoi(false);
  }
  const bouton = (texte: string) => (
    <label className="gp-photo-bouton">
      {envoi ? t("Ajout…") : texte}
      <input type="file" accept="image/*" multiple className="sr" disabled={envoi} onChange={(e) => { ajouter(e.target.files); e.target.value = ""; }} />
    </label>
  );
  if (!photos.length) {
    return (
      <div className="gp-photos-vide">
        <span>{t("Ajoutez jusqu'à {n} photos du salon ou de vos réalisations.", { n: MAX_PHOTOS })}</span>
        {bouton(t("Ajouter des photos"))}
      </div>
    );
  }
  return (
    <div className="gp-photos">
      <div className="es-photos">
        {photos.map((p, i) => (
          <div key={i} className="photo">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={p} alt={t("Photo {n}", { n: i + 1 })} />
            <button type="button" className="suppr" aria-label={t("Retirer la photo {n}", { n: i + 1 })} onClick={() => onChange(photos.filter((_, j) => j !== i))}>×</button>
          </div>
        ))}
      </div>
      <div className="es-photos-pied">
        <span>{t("{n} sur {total}", { n: photos.length, total: MAX_PHOTOS })}</span>
        {photos.length < MAX_PHOTOS ? bouton(t("Ajouter")) : null}
      </div>
    </div>
  );
}

const COCHE = (
  <span className="coche-noire" aria-hidden="true"><svg width="11" height="11" viewBox="0 0 12 12"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg></span>
);
const CADENAS = (
  <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5" fill="none" stroke="currentColor" strokeWidth="1.8" /></svg>
);

/** « 8 rue Mercière, 69002 Lyon » ⇄ adresse + code postal + ville */
function adresseComplete(b: Brouillon) {
  const fin = [b.cp, b.ville].filter(Boolean).join(" ");
  return [b.adresse, fin].filter(Boolean).join(", ");
}
function decouperAdresse(v: string): Pick<Brouillon, "adresse" | "cp" | "ville"> {
  const m = v.match(/^(.*?)[,\s]+(\d{5})\s*(.*)$/);
  if (m) return { adresse: m[1].trim(), cp: m[2], ville: m[3].trim() };
  return { adresse: v, cp: "", ville: "" };
}

/* ---------- Offre (écran Paiement) ---------- */
function Offre({ equipe, membres }: { equipe: boolean; membres: string }) {
  return (
    <div className="gp-offre">
      <div className="haut">
        <span className="nom"><strong>{equipe ? t("Offre Équipe") : t("Offre Salon")}</strong><span>{equipe ? t("4 {membres} ou plus", { membres }) : t("1 à 3 {membres}", { membres })}</span>{equipe ? <span>{t("Offre Salon, de 1 à 3 {membres} : {prix} / mois", { membres, prix: fmtPrice(1999) })}</span> : null}</span>
        <span><span className="prix">{fmtPrice(equipe ? 2999 : 1999)}</span><span className="mois"> {t("/ mois")}</span></span>
      </div>
      <div className="trait" />
      {[t("Votre page de réservation en ligne"), t("Agenda et alertes à chaque rendez-vous"), t("Rappel e-mail à vos clients la veille"), t("Sans engagement, résiliable en un clic")].map((x) => (
        <div key={x} className="avantage"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.2l2.8 2.8 6.2-6.4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>{x}</div>
      ))}
      {!equipe ? <div className="encart"><span>{t("4 {membres} ou plus", { membres })} : <b>{t("offre Équipe")}</b></span><strong>{fmtPrice(2999)} {t("/ mois")}</strong></div> : null}
    </div>
  );
}

/* ---------- Panneau de gauche (ordinateur) ---------- */
const PANNEAU: Partial<Record<Etape, [string, string, keyof typeof ILLUSTRATIONS]>> = {
  metier: ["On prépare tout selon votre métier.", "Prestations, durées et réglages pré-remplis.", "salon"],
  fiche: ["On part de votre fiche Google.", "Nom, adresse, photos et horaires repris automatiquement.", "salon"],
  infos: ["Vérifiez, on s’occupe du reste.", "Tout reste modifiable plus tard.", "salon"],
  assemblage: ["Vérifiez, on s’occupe du reste.", "Tout reste modifiable plus tard.", "salon"],
  horaires: ["Vos clients réservent sur vos horaires.", "Avec vos pauses, jour par jour.", "agenda"],
  prestations: ["Vos prestations, vos prix.", "Le nom, la durée et le prix de chaque prestation.", "agenda"],
  equipe: ["Chacun son agenda.", "Vos clients choisissent leur %membre%.", "agenda"],
  alertes: ["Prévenu à chaque rendez-vous.", "Sur votre téléphone et par e-mail.", "publier"],
  creation: ["Votre page prend forme.", "Vos horaires arrivent sur votre page.", "agenda"],
  apercu: ["Voici ce que verront vos clients.", "Sur téléphone comme sur ordinateur.", "publier"],
  paiement: ["%prix% par mois, sans engagement.", "Résiliable en un clic.", "publier"],
};
function Panneau({ etape, b, cree, prix }: { etape: Etape; b: Brouillon; cree: SalonCree | null; prix: string }) {
  const groupe = GROUPE[etape]?.[1] ?? (etape === "creation" ? 3 : etape === "assemblage" ? 1 : 3);
  const p = PANNEAU[etape];
  return (
    <>
      <div className="marque"><Logo taille={26} /></div>
      {etape === "enligne" && cree ? (
        <div className="centre">
          <ApercuTelephone salon={cree} petit />
          <TitreDegressif texte={t("{nom} est en ligne.", { nom: cree.nom })} as="p" className="titre petit" />
          <p className="lien-salon">{typeof window !== "undefined" ? `${window.location.host}/${cree.slug}` : `/${cree.slug}`}</p>
        </div>
      ) : p ? (
        <>
          <div className="texte" key={p[0]}>
            <div aria-hidden="true" style={{ lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: ILLUSTRATIONS[p[2]] }} />
            <TitreDegressif texte={t(p[0]).replace("%prix%", prix)} as="p" className="titre" />
            <p className="sous">{t(p[1]).replace("%membre%", metier(b.trade).membre)}</p>
          </div>
          <ol className="etapes">
            {[t("Votre salon"), t("Horaires et prestations"), t("Publier")].map((x, i) => (
              <li key={x} data-etat={i + 1 < groupe ? "fait" : i + 1 === groupe ? "courant" : "a-venir"}>
                <span className="num">{i + 1 < groupe ? <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg> : i + 1}</span>{x}

              </li>
            ))}
          </ol>
        </>
      ) : null}
    </>
  );
}

function ApercuTelephone({ salon, petit = false, interactif = false, membres = [] }: { salon: SalonCree; petit?: boolean; interactif?: boolean; membres?: string[] }) {
  const semaine = semaineDepuisLignes(salon.heures);
  const [choisie, setChoisie] = useState<string | undefined>(salon.prestations[1]?.id ?? salon.prestations[0]?.id);
  // Le téléphone tient en entier dans l'écran, sans défilement de la page.
  const ref = useRef<HTMLDivElement>(null);
  const [k, setK] = useState<number | null>(null);
  useEffect(() => {
    if (petit) return;
    const calculer = () => {
      const el = ref.current;
      if (!el) return;
      if (window.innerWidth >= 900) { setK(Math.max(0.5, Math.min(0.74, (window.innerHeight - 150) / 820))); return; }
      const haut = el.getBoundingClientRect().top + window.scrollY;
      setK(Math.max(0.4, Math.min(0.65, (window.innerHeight - haut - 128) / 820)));
    };
    calculer();
    window.addEventListener("resize", calculer);
    return () => window.removeEventListener("resize", calculer);
  }, [petit]);
  const taille = k ? { width: Math.round(366 * k), height: Math.round(820 * k), "--k": k } as React.CSSProperties : undefined;
  const prochain = useMemo(() => prochainCreneau(semaine), [semaine]);
  return (
    <div ref={ref} className={`gp-apercu${petit ? " petit" : ""}${interactif ? " interactif" : ""}`} style={taille} aria-label={t("Aperçu de votre page sur un téléphone")}>
      <div className="ecran-tel">
        {interactif ? (
          // Le vrai parcours client, joué dans le téléphone avec les infos saisies (créneaux fictifs, rien n'est réservé).
          <Reservation demo dansTelephone salon={{
            id: "apercu", slug: salon.slug, name: salon.nom, trade: salon.trade, address: salon.adresse, postal_code: "", city: salon.ville,
            phone: salon.telephone, photos: salon.photos, socials: {}, google_review_url: "https://www.google.com/maps", booking_days: 30, cancel_notice_minutes: 120, reservable: true,
            services: salon.prestations, hours: salon.heures,
            members: (membres.length ? membres : [metier(salon.trade).membre]).map((n, i) => ({ id: `m${i}`, first_name: n, slug: `m${i}`, services: salon.prestations.map((x) => x.id) })),
          }} />
        ) : <PageSalon apercu
          salon={{ nom: salon.nom, metier: metier(salon.trade).label, ville: salon.ville, adresse: salon.adresse, telephone: salon.telephone, photos: salon.photos, ouverture: etatOuverture(semaine) }}
          prestations={salon.prestations} choisie={choisie} onChoisir={interactif ? setChoisie : undefined}
          pied={<div className="cl-pied"><DoublePilule gauche={t("Prochain créneau")} droite={prochain}><span className="btn bloc">{t("Choisir un créneau")}</span></DoublePilule></div>} />}
      </div>
    </div>
  );
}

/** Premier quart d'heure libre selon les horaires saisis (aperçu seulement : pas de RDV encore). */
function prochainCreneau(semaine: Semaine, maintenant = new Date()): string {
  const min = (h: string) => { const [a, b] = h.split(":").map(Number); return a * 60 + b; };
  const jourIso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const auj = jourIso(maintenant);
  for (let i = 0; i < 8; i++) {
    const d = new Date(maintenant); d.setDate(d.getDate() + i);
    const plancher = i === 0 ? Math.ceil((maintenant.getHours() * 60 + maintenant.getMinutes() + 15) / 15) * 15 : 0;
    for (const p of semaine[d.getDay()] ?? []) {
      const debut = Math.max(min(p.starts), plancher);
      if (debut + 15 <= min(p.ends)) {
        const hh = `${Math.floor(debut / 60)}:${String(debut % 60).padStart(2, "0")}`;
        return `${quandRelatif(jourIso(d), auj)} ${heureAffichee(hh)}`;
      }
    }
  }
  return t("aucun");
}

/* ---------- Animation « on assemble » ---------- */
function Assemblage({ titre, sousTitre, lignes, fin }: { titre: string; sousTitre: string; lignes: string[]; fin?: () => void }) {
  const [fait, setFait] = useState(0);
  useEffect(() => {
    if (fait < lignes.length) {
      const t = setTimeout(() => setFait((f) => f + 1), 800);
      return () => clearTimeout(t);
    }
    if (fin) { const t = setTimeout(fin, 400); return () => clearTimeout(t); }
  }, [fait, lignes.length, fin]);
  return (
    <div className="gp-assemble" aria-live="polite">
      <div className="maquette" aria-hidden="true">
        <span className="photo" /><span className="l1" /><span className="l2" />
        <span className="duo"><span /><span /></span><span className="champ" /><span className="champ" /><span className="bouton" />
      </div>
      <div className="textes">
        <TitreDegressif texte={titre} className="gp-titre" />
        <p className="gp-sous">{sousTitre}</p>
      </div>
      <ul>
        {lignes.map((l, i) => (
          <li key={l} data-fait={i < fait ? "true" : "false"}>
            <span className="rond">{i < fait ? <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 6.2l2.3 2.3 4.7-4.9" fill="none" stroke="#fff" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg> : null}</span>
            {l}
          </li>
        ))}
      </ul>
      <div className="barre" aria-hidden="true"><span style={{ width: `${Math.round((fait / lignes.length) * 100)}%` }} /></div>
    </div>
  );
}

/* ---------- Fiche Google ---------- */
function EtapeFiche({ b, m, aller }: { b: Brouillon; m: ReturnType<typeof metier>; aller: (e: Etape, maj?: Partial<Brouillon>) => void }) {
  const [q, setQ] = useState(b.nom ? `${b.nom} ${b.ville}`.trim() : "");
  const [resultats, setResultats] = useState<{ id: string; nom: string; adresse: string }[]>([]);
  const [choisi, setChoisi] = useState<string | null>(null);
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
    setCherche(true); setErreur(""); setChoisi(null);
    const r = await fetch(`/api/fiche-google?q=${encodeURIComponent(q.trim())}`);
    const d = await r.json().catch(() => ({}));
    setCherche(false);
    if (!r.ok || d.erreur) return setErreur(t("La recherche Google ne répond pas. Vous pouvez continuer sans fiche."));
    setResultats(d.resultats ?? []);
    if (d.resultats?.length) setChoisi(d.resultats[0].id);
    else setErreur(t("Aucune fiche trouvée. Essayez avec le nom et la ville, ou continuez sans fiche."));
  }

  async function confirmer() {
    if (!choisi) return;
    setCherche(true);
    const r = await fetch(`/api/fiche-google?id=${encodeURIComponent(choisi)}`);
    const d = await r.json().catch(() => ({}));
    setCherche(false);
    const f = d.fiche;
    if (!f) return setErreur(t("Impossible de lire cette fiche. Continuez sans fiche."));
    const semaine = semaineDepuisGoogle(f.periods);
    aller("infos", {
      ficheId: f.id, nom: f.nom, adresse: f.adresse, cp: f.code_postal, ville: f.ville, tel: f.telephone,
      ...(semaine && !verifierSemaine(semaine) ? { semaine, horairesGoogle: true } : {}),
    });
  }

  const sansFiche = () => aller("infos", { ficheId: null, horairesGoogle: false });
  const ficheChoisie = resultats.find((r) => r.id === choisi);

  return (
    <div className="gp-corps">
      <TitreDegressif texte={t("Retrouvons votre salon.")} className="gp-titre" />
      {dispo === false ? (
        <>
          <p className="gp-sous">{t("Indiquez le nom de votre établissement : vous compléterez l'adresse juste après.")}</p>
          <form className="gp-corps-sans" onSubmit={(e) => { e.preventDefault(); if (q.trim().length >= 2) aller("infos", { nom: q.trim(), ficheId: null }); }}>
            <Champ label={t("Nom du salon")} value={q} onChange={(e) => setQ(e.target.value)} autoFocus maxLength={80} />
            <div className="cl-pied"><DoublePilule gauche={t("Votre salon")} droite={t("{n} sur {total}", { n: 1, total: 3 })}><Bouton type="submit" bloc disabled={q.trim().length < 2}>{t("Continuer")}</Bouton></DoublePilule></div>
          </form>
        </>
      ) : (
        <>
          <p className="gp-sous">{t("On reprend votre nom, adresse et horaires depuis Google.")}</p>
          <form onSubmit={chercher} className="gp-recherche">
            <Champ label={t("Nom du salon et ville")} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Maison Fade Lyon" autoFocus enterKeyHint="search" />
            <button type="submit" className="loupe" aria-label={t("Rechercher")} disabled={cherche || q.trim().length < 3}>
              <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.8" /><path d="M16 16l4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>
            </button>
          </form>
          {cherche && !resultats.length ? <p className="cl-libelle">{t("Recherche…")}</p> : null}
          {resultats.map((r) => (
            <button key={r.id} type="button" className="gp-fiche" aria-pressed={choisi === r.id} onClick={() => setChoisi(r.id)}>
              <span className="vignette" aria-hidden="true" />
              <span className="texte"><strong>{r.nom}</strong><span>{r.adresse}</span></span>
              {choisi === r.id ? COCHE : <span className="rond-vide" aria-hidden="true" />}
            </button>
          ))}
          {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
          <button type="button" className="cl-lien simple souligne" onClick={sansFiche}>{t("Je n'ai pas de fiche Google")}</button>
          {ficheChoisie ? (
            <div className="cl-pied"><DoublePilule gauche={t("Fiche trouvée")} droite={ficheChoisie.nom}><Bouton bloc onClick={confirmer} disabled={cherche}>{cherche ? t("Lecture de la fiche…") : t("C'est bien moi")}</Bouton></DoublePilule></div>
          ) : null}
        </>
      )}
    </div>
  );
}

/* ---------- Horaires ---------- */
type PropsEtape = {
  b: Brouillon; setB: (b: Brouillon) => void; aller: (e: Etape, maj?: Partial<Brouillon>) => void;
  erreur: string; setErreur: (s: string) => void;
};

function EtapeHoraires({ b, setB, aller, erreur, setErreur }: PropsEtape) {
  return (
    <div className="gp-corps g12">
      <TitreDegressif texte={t("Vos horaires d’ouverture.")} className="gp-titre" />
      {b.horairesGoogle ? <span className="gp-puce">{t("Repris de votre fiche Google")}</span> : null}
      <EditeurSemaine semaine={b.semaine} onChange={(semaine) => setB({ ...b, semaine })} onErreur={setErreur} />
      <p className="gp-note gauche">{t("Touchez une heure pour la changer. Congés et jours fériés : plus tard.")}</p>
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <div className="cl-pied">
        <DoublePilule gauche={t("Horaires et prestations")} droite={t("{n} sur {total}", { n: 2, total: 3 })}>
          <Bouton bloc onClick={() => { const e = verifierSemaine(b.semaine); if (e) return setErreur(e); aller("prestations"); }}>{t("Continuer")}</Bouton>
        </DoublePilule>
      </div>
    </div>
  );
}

/* ---------- Prestations ---------- */
function EtapePrestations({ b, setB, m, aller, erreur, setErreur }: PropsEtape & { m: ReturnType<typeof metier> }) {
  const [toutes, setToutes] = useState<string[]>([]);
  function maj(cle: string, champ: Partial<PrestationSaisie>) {
    setB({ ...b, prestations: b.prestations.map((p) => p.cle === cle ? { ...p, ...champ } : p) });
  }
  function valider() {
    const actives = b.prestations.filter((p) => p.actif !== false);
    if (actives.length === 0) return setErreur(t("Cochez au moins une prestation."));
    for (const p of actives) {
      if (!p.title.trim()) return setErreur(t("Chaque prestation doit avoir un nom."));
      if (Number.isNaN(versPrix(p.prix))) return setErreur(t("Prix de « {nom} » : un nombre, par exemple 20 ou 22,50.", { nom: p.title }));
    }
    aller("equipe");
  }
  return (
    <div className="gp-corps g10">
      <TitreDegressif texte={t("Que proposez-vous\u00a0?")} className="gp-titre" />
      <p className="gp-sous">{t("Suggestions pour votre métier. Touchez un nom pour le modifier, puis la durée et le prix.")}</p>
      {b.prestations.map((p) => {
        const actif = p.actif !== false;
        return (
          <div key={p.cle} className="gp-presta" data-actif={actif ? "true" : "false"}>
            <div className="haut">
              <label className="nom">
                <input aria-label={t("Nom de la prestation")} value={p.title} maxLength={80} onChange={(e) => maj(p.cle, { title: e.target.value })} placeholder={t("Nom de la prestation")} />
                <svg width="13" height="13" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1-4L16 5l3 3L8 19z" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" /></svg>
              </label>
              <label className="prix">
                <input aria-label={t("Prix en euros")} inputMode="decimal" value={p.prix} placeholder="—" size={3}
                  onChange={(e) => maj(p.cle, { prix: e.target.value.replace(/[^0-9,.]/g, "") })} />
                <span aria-hidden="true">€</span>
              </label>
              <button type="button" className={actif ? "coche-noire" : "rond-vide"} aria-pressed={actif}
                aria-label={actif ? t("Retirer {nom}", { nom: p.title }) : t("Proposer {nom}", { nom: p.title })}
                onClick={() => maj(p.cle, { actif: !actif })}>
                {actif ? <svg width="11" height="11" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3.5" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" /></svg> : null}
              </button>
            </div>
            <div className="durees" role="group" aria-label={t("Durée")}>
              {DUREES.filter((d) => toutes.includes(p.cle) || [20, 30, 45, 60].includes(d) || d === p.duration_min).map((d) => (
                <button key={d} type="button" aria-pressed={p.duration_min === d} onClick={() => maj(p.cle, { duration_min: d })}>{libelleDuree(d)}</button>
              ))}
              {!toutes.includes(p.cle) ? <button type="button" aria-label={t("Autres durées")} onClick={() => setToutes([...toutes, p.cle])}>…</button> : null}
            </div>
          </div>
        );
      })}
      <button type="button" className="gp-ajout" onClick={() => setB({ ...b, prestations: [...b.prestations, { cle: nouvelleCle(), title: "", duration_min: 30, prix: "", actif: true }] })}>
        {t("+ Ajouter une prestation")}
      </button>
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <div className="cl-pied"><DoublePilule gauche={t("Horaires et prestations")} droite={t("{n} sur {total}", { n: 2, total: 3 })}><Bouton bloc onClick={valider}>{t("Continuer")}</Bouton></DoublePilule></div>
    </div>
  );
}

/* ---------- Équipe ---------- */
function EtapeEquipe({ b, setB, m, aller, erreur, setErreur }: PropsEtape & { m: ReturnType<typeof metier> }) {
  const n = b.equipe.filter((x) => x.first_name.trim()).length;
  // Votre propre prénom encore vide : le champ est ouvert d'office, pour qu'on comprenne qu'il faut le taper.
  const [edite, setEdite] = useState<string | null>(() => b.equipe.find((x) => x.me && !x.first_name.trim())?.cle ?? null);
  function ajouter() {
    const cle = nouvelleCle();
    setB({ ...b, equipe: [...b.equipe, { cle, first_name: "", me: false }] });
    setEdite(cle);
  }
  return (
    <div className="gp-corps g10">
      <TitreDegressif texte={m.quiQuestion.replace(/ \?$/, "\u00a0?")} className="gp-titre" />
      <p className="gp-sous">{t("Vos clients pourront choisir avec qui. Chacun a son agenda, que vous pourrez ensuite adapter à ses propres horaires.")}</p>
      {b.equipe.map((x, i) => (
        <div key={x.cle} className="gp-membre">
          <span className="rond" aria-hidden="true">{(x.first_name.trim()[0] ?? "?").toUpperCase()}</span>
          {edite === x.cle ? (
            <>
              <label className="saisie">
                <span>{x.me ? t("Vous : tapez votre prénom") : t("Prénom du {membre}", { membre: m.membre })}</span>
                <input autoFocus value={x.first_name} maxLength={60} placeholder={t("Ex. Karim")} autoComplete={x.me ? "given-name" : "off"}
                  onChange={(e) => setB({ ...b, equipe: b.equipe.map((y) => y.cle === x.cle ? { ...y, first_name: e.target.value } : y) })}
                  onKeyDown={(e) => { if (e.key === "Enter") setEdite(null); }} />
              </label>
              {!x.me ? <button type="button" className="action" onClick={() => { setB({ ...b, equipe: b.equipe.filter((y) => y.cle !== x.cle) }); setEdite(null); }}>{t("Retirer")}</button> : null}
              <button type="button" className="action noir" onClick={() => setEdite(null)}>OK</button>
            </>
          ) : (
            <>
              <span className="nom">{x.first_name || <span className="vide">{t("Sans prénom")}</span>}{x.me ? ` ${t("(moi)")}` : ""}</span>
              <button type="button" className="action" onClick={() => setEdite(x.cle)} aria-label={t("Modifier {nom}", { nom: x.first_name })}>{t("Modifier")}</button>
            </>
          )}
        </div>
      ))}
      <button type="button" className="gp-ajout" onClick={ajouter}>{t("+ Ajouter un {membre}", { membre: m.membre })}</button>
      {!b.equipe.some((x) => x.me) ? (
        <button type="button" className="cl-lien simple souligne" onClick={() => setB({ ...b, equipe: [{ cle: nouvelleCle(), first_name: "", me: true }, ...b.equipe] })}>{t("Je prends aussi des clients")}</button>
      ) : null}
      {n >= 4 ? <p className="gp-note gauche">{t("À partir de 4 {membres}, c'est l'offre Équipe : {prix} / mois.", { membres: m.membres, prix: fmtPrice(2999) })}</p> : null}
      {erreur ? <p className="message erreur" role="alert">{erreur}</p> : null}
      <div className="cl-pied">
        <DoublePilule gauche={t("Horaires et prestations")} droite={t("{n} sur {total}", { n: 2, total: 3 })}>
          <Bouton bloc onClick={() => { if (n === 0) return setErreur(t("Ajoutez au moins une personne qui reçoit les clients.")); aller("alertes"); }}>{t("Continuer")}</Bouton>
        </DoublePilule>
      </div>
    </div>
  );
}

/* ---------- Page en ligne ---------- */
function EnLigne({ salon, prix, demo }: { salon: SalonCree; prix: string; demo: boolean }) {
  const [copie, setCopie] = useState(false);
  // Démo : la « page » est la démo de page salon, remplie avec ce qui a été saisi.
  const url = useMemo(() => `${window.location.origin}/${demo ? "design/salon" : salon.slug}`, [salon.slug, demo]);
  const texte = t("Prenez rendez-vous chez {nom} en ligne : {url}", { nom: salon.nom, url });
  const copier = async () => { await navigator.clipboard.writeText(url).catch(() => {}); setCopie(true); setTimeout(() => setCopie(false), 2000); };
  return (
    <div className="gp-enligne">
      <div aria-hidden="true" style={{ lineHeight: 0 }} dangerouslySetInnerHTML={{ __html: ILLU_ENLIGNE }} />
      <TitreDegressif texte={t("Votre page est en ligne.")} className="gp-titre grand" anime />
      <div className="gp-lien">
        <span>{url.replace(/^https?:\/\//, "")}</span>
        <button type="button" onClick={copier}>{copie ? t("Copié") : t("Copier")}</button>
      </div>
      <p className="gp-sous">{t("Partagez-la pour recevoir vos premiers rendez-vous :")}</p>
      <div className="gp-partage">
        <button type="button" onClick={async () => { await copier(); window.open("https://www.instagram.com/accounts/edit/", "_blank", "noopener"); }}>
          <span className="rond">{ICONES.instagram}</span>Instagram</button>
        <a href={`https://wa.me/?text=${encodeURIComponent(texte)}`} target="_blank" rel="noopener"><span className="rond">{ICONES.whatsapp}</span>WhatsApp</a>
        <a href={demo ? "/design/espace/page" : "/espace/page"}><span className="rond">{ICONES.qr}</span>{t("QR comptoir")}</a>
        <a href="https://business.google.com/" target="_blank" rel="noopener"><span className="rond">{ICONES.google}</span>{t("Fiche Google")}</a>
      </div>
      <div className="cl-pied"><DoublePilule gauche={t("Abonnement actif")} droite={`${prix} ${t("/ mois")}`}><a className="btn bloc" href={demo ? "/design/espace" : "/espace"}>{t("Voir mon agenda")}</a></DoublePilule></div>
    </div>
  );
}

const ICONES = {
  instagram: <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="5.5" fill="#0F0F10" /><circle cx="12" cy="12" r="4" fill="none" stroke="#fff" strokeWidth="1.9" /><circle cx="17" cy="7" r="1.2" fill="#fff" /></svg>,
  whatsapp: <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0F0F10" d="M12 2.5a9.5 9.5 0 0 0-8.2 14.3L2.5 21.5l4.8-1.3A9.5 9.5 0 1 0 12 2.5z" /><path fill="#fff" d="M8.8 7.4c.3 0 .5 0 .6.4l.8 1.9c.1.3 0 .5-.1.6l-.5.6c-.2.2-.2.4 0 .6.8 1.4 1.8 2.3 3.2 3 .3.1.5.1.6-.1l.7-.9c.2-.2.4-.2.6-.2l1.9.9c.3.1.4.3.4.5-.1 1.1-1 2-2.2 2.1-.9.1-2.1-.3-4-1.5-2-1.3-3.3-3.3-3.7-4.4-.4-1.2 0-2.3.8-3 .3-.4.6-.5.9-.5z" /></svg>,
  qr: <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><rect x="4" y="4" width="6.5" height="6.5" rx="1.5" fill="#0F0F10" /><rect x="13.5" y="4" width="6.5" height="6.5" rx="1.5" fill="#0F0F10" /><rect x="4" y="13.5" width="6.5" height="6.5" rx="1.5" fill="#0F0F10" /><rect x="13.5" y="13.5" width="2.8" height="2.8" fill="#0F0F10" /><rect x="17.2" y="17.2" width="2.8" height="2.8" fill="#0F0F10" /></svg>,
  google: <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true"><path fill="#0F0F10" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" /><path fill="#0F0F10" d="M12 22c2.7 0 5-.9 6.6-2.5l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" /><path fill="#0F0F10" d="M6.4 13.9a6 6 0 0 1 0-3.8V7.5H3.1a10 10 0 0 0 0 9z" /><path fill="#0F0F10" d="M12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5l3.3 2.6C7.2 7.8 9.4 6 12 6z" /></svg>,
};

const ILLU_ENLIGNE = `<svg width="150" height="150" viewBox="0 0 210 230" aria-hidden="true"><defs><linearGradient id="gok" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFA3C2"></stop><stop offset=".45" stop-color="#FFE2EC"></stop><stop offset="1" stop-color="#E4E4E8"></stop></linearGradient></defs><ellipse cx="105" cy="200" rx="92" ry="22" fill="#0F0F10"></ellipse><ellipse cx="105" cy="193" rx="92" ry="22" fill="#FFFFFF" stroke="#0F0F10" stroke-width="2.5"></ellipse><ellipse cx="105" cy="193" rx="70" ry="15" fill="none" stroke="#0F0F10" stroke-width="1.5" stroke-dasharray="3 5"></ellipse><circle cx="105" cy="112" r="62" fill="#0F0F10"></circle><circle cx="99" cy="104" r="62" fill="url(#gok)" stroke="#0F0F10" stroke-width="2.5"></circle><path d="M72 106l20 20 38-42" fill="none" stroke="#0F0F10" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"></path><path d="M172 40l3 7 7 1-5 5 1 7-6-3-6 3 1-7-5-5 7-1z" fill="#FFFFFF" stroke="#0F0F10" stroke-width="2"></path></svg>`;
