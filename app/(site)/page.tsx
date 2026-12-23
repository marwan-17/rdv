import type { Metadata } from "next";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { AccueilVivant } from "@/components/site/AccueilVivant";
import { BoutonRose, Capsule, Coche, Faq, Fleche, JsonLd, Surtitre, faqSchema } from "@/components/site/Commun";
import { PiedDePage } from "@/components/site/PiedDePage";
import { CERCLES, PICTOS } from "@/components/site/illustrations";
import { APPLI_TEL, BANDE, ETAPES_TEL, HERO_ORDI, HERO_TEL, JOURNEE_ORDI, JOURNEE_TEL, PAGE_TEL } from "@/components/site/visuelsAccueil";
import { APPLI, CONTACT, FAQ_ACCUEIL, SITE } from "@/lib/site/contenu";
import "./accueil.css";

export const metadata: Metadata = {
  title: { absolute: "Go RDV · Logiciel de rendez-vous en ligne, 19,99 €/mois" },
  description: "Go RDV, votre page de réservation en ligne pour 19,99 € par mois, sans engagement ni commission. Barbiers, coiffeurs, instituts : vos clients réservent seuls, sans compte.",
  alternates: { canonical: "/" },
  openGraph: { title: "Go RDV · Un lien. 3 clics. Réservé.", description: "Votre page de réservation en ligne pour 19,99 € par mois, sans engagement.", url: "/" },
};

/** « Votre page, étape par étape » : la dernière étape n'apparaît que sur téléphone (choix de marwan). */
const ETAPES = [
  { titre: "Il choisit sa prestation", texte: "Vos prix et vos durées sont affichés. Plus besoin de les donner au téléphone." },
  { titre: "Il choisit son créneau", texte: "Avec le barbier qu’il veut. Il ne voit que les horaires libres." },
  { titre: "Il laisse son nom", texte: "Sans compte, sans mot de passe, sans appli à installer." },
  { titre: "C’est réservé", texte: "Et votre page l’invite à vous laisser une note sur Google, ou à s’abonner à votre Instagram." },
];

const PRET = [
  { titre: "Choisissez votre métier", texte: "Barbier, coiffure, esthétique… Les prestations et durées sont déjà prêtes, vous ajustez les prix." },
  { titre: "Posez vos horaires", texte: "Vos jours, vos pauses, chaque membre de l’équipe. On calcule les créneaux tout seuls." },
  { titre: "Partagez votre lien", texte: "Sur votre fiche Google, en bio Instagram ou en QR au comptoir. Les rendez-vous arrivent." },
];

const COMPARER = [
  { titre: "Go RDV ou Planity ?", texte: "Prix affiché, caisse, compte client : les différences, honnêtement.", href: "/alternative-planity" },
  { titre: "Go RDV ou Booksy ?", texte: "Ce que chacun fait, pour qui, et à quel prix.", href: "/alternative-booksy" },
  { titre: "Les logiciels pour barbiers en 2027", texte: "Le comparatif des principaux outils, mis à jour chaque mois.", href: "/comparatif/logiciels-reservation-barbier" },
];

const INCLUS = ["Rendez-vous illimités", "Rappel par e-mail à vos clients", "Sans commission", "Sans engagement"];

/** Titre du hero : « Un lien. 3 clics. Réservé. », graisse dégressive, mot par mot au chargement. */
function TitreHero() {
  const mots = ["Un", "lien.", "3", "clics.", "Réservé."];
  let i = 0;
  return (
    <h1 className="h-h1" aria-label="Un lien. 3 clics. Réservé.">
      <span aria-hidden="true">
        {mots.map((m, k) => (
          <span key={m}>
            {k === 2 ? <br className="h-tel" /> : k === 4 ? <br /> : null}
            <span className="mot-hero" style={{ ["--i" as string]: k }}><span>
              {[...m].map((c) => { const n = i++; return <span key={n} style={{ fontWeight: Math.round(800 - n * (500 / 20)) }}>{c}</span>; })}
            </span></span>{" "}
          </span>
        ))}
      </span>
    </h1>
  );
}

/** Visuel tiré de la maquette. */
function Visuel({ html, className = "", ...reste }: { html: string; className?: string } & Record<`data-${string}`, string>) {
  return <div className={`h-visuel ${className}`} {...reste} dangerouslySetInnerHTML={{ __html: html }} />;
}

/** Section calculée seulement à son approche : hauteurs estimées sur ordinateur (o) et sur téléphone (t). */
const haut = (o: number, t: number) => ({ ["--ho" as string]: `${o}px`, ["--ht" as string]: `${t}px` });

export default function Accueil() {
  const schema = [
    {
      "@context": "https://schema.org", "@type": "SoftwareApplication", name: "Go RDV", applicationCategory: "BusinessApplication", operatingSystem: "Web",
      url: SITE, description: "Logiciel de prise de rendez-vous en ligne pour barbiers, coiffeurs, instituts et indépendants. Page de réservation sans compte client, sans engagement ni commission.",
      offers: [
        { "@type": "Offer", name: "Salon (1 à 3 personnes)", price: "19.99", priceCurrency: "EUR", url: `${SITE}/tarifs` },
        { "@type": "Offer", name: "Équipe (dès 4 personnes)", price: "29.99", priceCurrency: "EUR", url: `${SITE}/tarifs` },
      ],
      inLanguage: ["fr", "en", "es", "de", "it"],
    },
    { "@context": "https://schema.org", "@type": "Organization", name: "Go RDV", url: SITE, logo: `${SITE}/icone/go-rdv-512.png`, email: CONTACT },
    faqSchema(FAQ_ACCUEIL),
  ];

  return (
    <main>
      <JsonLd data={schema} />

      {/* Hero */}
      <section className="h-hero">
        <TitreHero />
        <p className="h-chapo">Vos clients réservent sur votre page. Vous suivez tout sur votre tableau de bord et votre appli.</p>
        <Visuel html={HERO_ORDI} className="h-ordi" data-hero="ordi" />
        <Visuel html={HERO_TEL} className="h-tel" data-hero="tel" />
        <div className="h-appel"><BoutonRose /><span>19,99 € par mois, sans engagement</span></div>
      </section>

      {/* Rassurance */}
      <div className="h-bande" role="group" aria-label="Pourquoi nous faire confiance">
        <div className="h-defile">
          <div dangerouslySetInnerHTML={{ __html: BANDE }} />
          <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: BANDE }} />
        </div>
      </div>

      {/* Votre page, étape par étape */}
      <section id="etapes" className="h-bloc h-etapes" data-q="0">
        <div className="tete">
          <TitreDegressif texte={"Votre page,\nétape par étape."} as="h2" className="h-t ap" />
          <p className="h-p ap">Voici ce que voit votre client quand il ouvre votre lien.</p>
        </div>
        <div className="corps">
          <div className="h-onglets">
            {ETAPES.map((e, i) => <button key={e.titre} type="button" data-etape={i} aria-pressed={i === 0} aria-label={i < 3 ? `Étape ${i + 1}` : undefined}>{i < 3 ? i + 1 : "Réservé"}</button>)}
          </div>
          <div className="h-liste">
            {ETAPES.map((e, i) => (
              <button key={e.titre} type="button" className={`h-etape${i === 3 ? " fin" : ""}`} data-etape={i} aria-pressed={i === 0}>
                <span className="n" aria-hidden="true">{i + 1}</span>
                <span className="x"><b>{e.titre}</b><span>{e.texte}</span></span>
              </button>
            ))}
          </div>
          <Visuel html={ETAPES_TEL} className="cadre" />
        </div>
      </section>

      {/* Tableau de bord, page, appli */}
      <section className="h-bloc h-espace h-loin" style={haut(1712, 2264)}>
        <div className="h-journee">
          <div className="tete">
            <TitreDegressif texte={"Votre journée,\nd’un coup d’œil."} as="h2" className="h-t ap" />
            <p className="h-p ap">Le tableau de bord : vos rendez‑vous, votre équipe, vos clients. Sur ordinateur ou sur téléphone (application).</p>
          </div>
          <Visuel html={JOURNEE_ORDI} className="h-ordi" data-journee="ordi" />
          <Visuel html={JOURNEE_TEL} className="h-tel" data-journee="tel" />
        </div>
        <div className="h-cartes">
          <div className="h-carte">
            <TitreDegressif texte={"Une page,\nun lien."} as="h2" className="h-t ap" />
            <p className="h-p">Vos prix, vos horaires, votre équipe. Vos clients réservent sans compte et sans rien installer.</p>
            <ul className="h-puces"><li>Bio Instagram</li><li>Fiche Google</li><li>WhatsApp</li><li>QR code</li></ul>
            <Visuel html={PAGE_TEL} />
          </div>
          <div className="h-carte gris">
            <TitreDegressif texte={"Votre salon\ndans la poche."} as="h2" className="h-t ap" />
            <p className="h-p">L’appli Go RDV pour iPhone. Un client réserve, votre téléphone vous prévient. Vos salariés sont prévenus aussi, depuis leur espace.</p>
            {APPLI.enLigne
              ? <a href={APPLI.lien} target="_blank" rel="noopener" className="h-appli"><BadgeAppli haut="Installer l’appli" bas="Sur l’App Store" /></a>
              : <span className="h-appli"><BadgeAppli haut="Bientôt" bas="Sur l’App Store" /></span>}
            <Visuel html={APPLI_TEL} />
          </div>
        </div>
      </section>

      {/* Prêt avant votre prochain client */}
      <section id="pret" className="h-bloc h-pret h-loin" style={haut(620, 1323)}>
        <TitreDegressif texte="Prêt avant votre prochain client." as="h2" className="h-t ap" />
        <div className="s-etapes">
          {PRET.map((e, i) => (
            <div key={e.titre} className="s-etape ap" style={{ ["--d" as string]: `${i * 0.1}s` }}>
              <div className="tete"><span className="num">{i + 1}</span><div className="picto" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PICTOS[i] }} /></div>
              <h3 className="s-h3">{e.titre}</h3>
              <p className="s-texte">{e.texte}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Vos clients, vous les avez déjà */}
      <section className="h-bloc h-clients h-loin" style={haut(451, 585)}>
        <div>
          <TitreDegressif texte={"Vos clients,\nvous les\navez déjà."} as="h2" className="h-t ap" />
          <p className="h-p ap">Go RDV ne vous en amène pas. Il remplace les appels et les messages par un lien.</p>
        </div>
        <div className="h-fil ap">
          <div className="recu">Salut, t’as une place samedi ?</div>
          <div className="envoye"><Lien />go-rdv.app/maison-fade</div>
          <div className="ok"><Coche taille={18} /><div><b>Réservé.</b><span>Samedi 15:30, avec Yanis</span></div></div>
        </div>
      </section>

      {/* Prix */}
      <section id="prix" className="h-bloc h-tarif h-loin" style={haut(466, 553)}>
        <div className="h-prix">
          <div className="g">
            <h2>La page, le tableau de bord et l’appli</h2>
            <div className="montant">19,99 €</div>
            <p>par mois, de 1 à 3 personnes.<br />29,99 € dès la quatrième.</p>
          </div>
          <div className="d">
            <ul>{INCLUS.map((x) => <li key={x}><Coche />{x}</li>)}</ul>
            <BoutonRose />
          </div>
        </div>
      </section>

      {/* Comparer */}
      <section id="comparer" className="h-bloc h-comparer h-loin" style={haut(516, 768)}>
        <div className="s-entete-section ap">
          <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
            <Surtitre point>Vous changez d’outil ?</Surtitre>
            <TitreDegressif texte={"Comparez\navant de choisir."} as="h2" className="h-t" />
          </div>
          <p className="s-texte">Chaque outil a ses points forts. On vous dit ce que fait Go RDV, ce qu’il ne fait pas, et pour qui il est fait.</p>
        </div>
        <div className="s-cartes3">
          {COMPARER.map((c, i) => (
            <a key={c.href} href={c.href} className="s-carte-lien ap" style={{ ["--d" as string]: `${i * 0.08}s` }}>
              <span className="t">{c.titre}<Fleche /></span>
              <span className="d">{c.texte}</span>
            </a>
          ))}
        </div>
      </section>

      {/* Questions */}
      <section id="questions" className="h-bloc h-questions h-loin" style={haut(901, 1084)}>
        <div className="s-faq-grille">
          <div className="ap">
            <Surtitre point>Questions fréquentes</Surtitre>
            <TitreDegressif texte="Vos questions." as="h2" className="h-t" />
            <p className="s-texte">Une autre question ?<br />Écrivez-nous à <a href={`mailto:${CONTACT}`} style={{ whiteSpace: "nowrap" }}>{CONTACT}</a>, on répond dans la journée.</p>
          </div>
          <Faq faq={FAQ_ACCUEIL} ouvertes={1} className="ap" />
        </div>
      </section>

      {/* Dernier appel, formulaire et pied de page */}
      <section className="s-fin h-fin h-loin" data-defil style={haut(1161, 2011)}>
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: CERCLES }} style={{ display: "contents" }} />
        <div className="h-fin-in">
          <div className="cta">
            <TitreDegressif texte={"Votre page\nen ligne\nce soir."} as="h2" className="h-t ap" />
            <p className="h-p">Créez votre compte avec Google ou un code par e-mail. Pas de mot de passe à retenir.</p>
            <Capsule />
          </div>
          <div className="h-question" id="une-question">
            <form data-question="" method="post">
              <h2><b>Une</b> question ?</h2>
              <p>Entrez vos coordonnées, notre équipe vous recontacte dans les 24 h.</p>
              <div className="duo">
                <label>Prénom<input type="text" name="prenom" autoComplete="given-name" placeholder="Karim" maxLength={80} required /></label>
                <label>Téléphone<input type="tel" name="telephone" autoComplete="tel" placeholder="06 12 34 56 78" maxLength={30} required /></label>
              </div>
              <label>E-mail<input type="email" name="email" autoComplete="email" placeholder="karim@exemple.fr" maxLength={160} required /></label>
              <label>Votre question<textarea name="question" rows={2} placeholder="Dites-nous tout." maxLength={2000} /></label>
              <div className="piege" aria-hidden="true"><label>Ne pas remplir<input type="text" name="site" tabIndex={-1} autoComplete="off" /></label></div>
              {/* Activé par lib/site/accueil.ts : sans script, pas d’envoi possible. */}
              <button type="submit" disabled>Être recontacté</button>
              <noscript><small>Écrivez-nous à {CONTACT}.</small></noscript>
              <span className="erreur" role="alert" hidden />
              <small>Vos coordonnées servent seulement à vous répondre. <a href="/confidentialite">Confidentialité</a></small>
            </form>
            <div className="h-merci" role="status" tabIndex={-1} hidden>
              <Coche taille={26} /><b>C’est envoyé.</b><p>On vous recontacte dans les 24 h.</p>
            </div>
          </div>
        </div>
        <PiedDePage />
      </section>
      <AccueilVivant />
    </main>
  );
}

function BadgeAppli({ haut, bas }: { haut: string; bas: string }) {
  return <><img src="/icone/go-rdv-192.png" alt="" width={44} height={44} loading="lazy" decoding="async" /><span><small>{haut}</small><span>{bas}</span></span></>;
}

function Lien() {
  return <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round"><path d="M6.5 9.5a2.8 2.8 0 0 0 4 0l2.4-2.4a2.8 2.8 0 0 0-4-4L7.700 4.300" /><path d="M9.500 6.500a2.800 2.800 0 0 0-4 0L3.100 8.900a2.800 2.800 0 0 0 4 4l1.200-1.200" /></svg>;
}
