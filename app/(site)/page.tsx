import type { Metadata } from "next";
import { TitreDegressif } from "@/components/ui/TitreDegressif";
import { BoutonRose, Capsule, Coche, Faq, Fleche, JsonLd, Surtitre, faqSchema } from "@/components/site/Commun";
import { Echelle } from "@/components/site/Echelle";
import { DemoEspace } from "@/components/site/DemoEspace";
import { PiedDePage } from "@/components/site/PiedDePage";
import { CERCLES, CLIENT_TELS, DEMO, ECRANS, HERO_FICHES, PICTOS } from "@/components/site/illustrations";
import { CONTACT, FAQ_ACCUEIL, INSCRIPTION, SITE } from "@/lib/site/contenu";

export const metadata: Metadata = {
  title: { absolute: "Go RDV · Logiciel de rendez-vous en ligne, 19,99 €/mois" },
  description: "Go RDV, votre page de réservation en ligne pour 19,99 € par mois, sans engagement ni commission. Barbiers, coiffeurs, instituts : vos clients réservent seuls, sans compte.",
  alternates: { canonical: "/" },
  openGraph: { title: "Go RDV · Vos clients réservent seuls.", description: "Votre page de réservation en ligne pour 19,99 € par mois, sans engagement.", url: "/" },
};

const ETAPES = [
  { titre: "Choisissez votre métier", texte: "Barbier, coiffure, esthétique… Les prestations et durées sont déjà prêtes, vous ajustez les prix." },
  { titre: "Posez vos horaires", texte: "Vos jours, vos pauses, chaque membre de l’équipe. On calcule les créneaux tout seuls." },
  { titre: "Partagez votre lien", texte: "Sur votre fiche Google, en bio Instagram ou en QR au comptoir. Les rendez-vous arrivent." },
];

const METIERS_PUCES = [
  { label: "Barbier", href: "/barbier" },
  { label: "Coiffure", href: "/coiffeur" },
  { label: "Beauté et ongles", href: "/institut-de-beaute" },
  { label: "Santé et bien-être", href: "/sante-bien-etre" },
  { label: "Coach sportif", href: "/coach-sportif" },
];

const COMPARER = [
  { titre: "Go RDV ou Planity ?", texte: "Prix, engagement, compte client : les différences, honnêtement.", href: "/alternative-planity" },
  { titre: "Go RDV ou Booksy ?", texte: "Ce que chacun fait, pour qui, et à quel prix.", href: "/alternative-booksy" },
  { titre: "Les logiciels pour barbiers en 2027", texte: "Le comparatif des principaux outils, mis à jour chaque mois.", href: "/comparatif/logiciels-reservation-barbier" },
];

/** Titre du hero : graisse dégressive sur « Vos clients », puis 600 (comme la maquette). */
function TitreHero() {
  const debut = "Vosclients";
  let i = 0;
  const lettres = (mot: string) => [...mot].map((c) => { const n = i++; return <span key={n} style={{ fontWeight: Math.round(800 - n * 20.9) }}>{c}</span>; });
  const mot = (contenu: React.ReactNode, k: number) => <span className="mot-hero" style={{ ["--i" as string]: k }}><span>{contenu}</span><span className="flou">{contenu}</span></span>;
  return (
    <h1 className="s-h1" aria-label="Vos clients réservent seuls.">
      <span aria-hidden="true">
        {mot(lettres(debut.slice(0, 3)), 0)}{" "}{mot(lettres(debut.slice(3)), 1)}{" "}{mot("réservent", 2)} {mot("seuls.", 3)}
      </span>
    </h1>
  );
}

/**
 * Pour que la page réponde tout de suite :
 * - la démo (sous l'écran, à 989 px au plus haut) n'est calculée qu'au premier geste (réveil : lib/site/navigateur.ts) ;
 * - les écrans du hero sont calculés un par un après le premier affichage du texte.
 */
const AVANT_HERO = "(function(c){c.add('attente-illu');if(matchMedia('(max-height:979px)').matches&&!location.hash)c.add('attente-demo')})(document.documentElement.classList)";
const APRES_HERO = "(function(d){var e=[].slice.call(d.querySelectorAll('.s-hero-illu .s-echelle>div>div>div>div'));function f(){var x=e.shift();if(!x){d.documentElement.classList.remove('attente-illu');return}x.style.contentVisibility='visible';g()}function g(){requestAnimationFrame(function(){setTimeout(f)})}g()})(document)";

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
      <script dangerouslySetInnerHTML={{ __html: AVANT_HERO }} />
      <JsonLd data={schema} />

      {/* 1. Hero */}
      <section className="s-conteneur s-hero">
        <div className="s-hero-texte">
          <Surtitre>Logiciel de rendez-vous en ligne · barbiers, coiffeurs, instituts</Surtitre>
          <TitreHero />
          <p className="s-lede">Go RDV, c’est votre page de réservation en ligne pour 19,99 € par mois, sans engagement. Vous fixez vos horaires, vos clients réservent en 3 clics.</p>
          <div className="s-hero-actions">
            <BoutonRose />
            <a href="/comparer" className="s-concurrent">
              <span className="haut">Vous êtes sur<span className="s-fen"><span className="s-roul"><span>Planity ?</span><span>Booksy ?</span><span>Treatwell ?</span><span>Fresha ?</span><span>Planity ?</span></span></span></span>
              <span className="bas">Comparez avec Go RDV →</span>
            </a>
          </div>
        </div>
        <div className="s-hero-illu" aria-hidden="true" data-defil>
          <Echelle html={HERO_FICHES} largeur={560} style={{ position: "relative", height: 780, margin: "0 auto" }} />
        </div>
      </section>
      <script dangerouslySetInnerHTML={{ __html: APRES_HERO }} />

      {/* 1 ter. Démo de l'espace gérant */}
      <section id="demo" className="s-demo" aria-label="Démo de l’espace gérant" data-defil data-noir>
        <DemoEspace html={DEMO} />
      </section>

      {/* 1 bis. Trois faits */}
      <section className="s-conteneur" style={{ paddingBottom: 112, display: "flex", flexDirection: "column", gap: 20 }}>
        <div className="s-faits">
          <div className="s-fait sombre ap"><span className="grand" data-compte="19.99" data-dec="2" data-suffixe=" €">19,99 €</span><p>par mois, affiché et le même pour tous. 29,99 € dès 4 personnes.</p></div>
          <div className="s-fait ap" style={{ ["--d" as string]: ".08s" }}><span className="grand" data-compte="2" data-depart="9" data-suffixe=" clics">2 clics</span><p>pour résilier, en ligne. Pas d’engagement ni de lettre recommandée.</p></div>
          <div className="s-fait ap" style={{ ["--d" as string]: ".16s" }}><span className="grand">0 compte</span><p>à créer pour vos clients : ils réservent sans mot de passe ni appli.</p></div>
        </div>
        <p className="s-texte" style={{ fontSize: 14 }}>Sans commission sur vos rendez-vous. Paiement par carte, facture chaque mois.</p>
      </section>

      {/* 2. Trois étapes */}
      <section id="etapes" className="s-conteneur" style={{ paddingBottom: 24, display: "flex", flexDirection: "column", gap: 40, scrollMarginTop: 100 }}>
        <TitreDegressif texte="Prêt avant votre prochain client." as="h2" className="s-h2 ap" />
        <div className="s-etapes">
          {ETAPES.map((e, i) => (
            <div key={e.titre} className="s-etape ap" style={{ ["--d" as string]: `${i * 0.1}s` }}>
              <div className="tete"><span className="num">{i + 1}</span><div className="picto" aria-hidden="true" dangerouslySetInnerHTML={{ __html: PICTOS[i] }} /></div>
              <h3 className="s-h3">{e.titre}</h3>
              <p className="s-texte">{e.texte}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. Côté client */}
      <section className="s-conteneur s-client" id="client">
        <div className="s-client-texte ap">
          <TitreDegressif texte="Trois touches, et c’est réservé." as="h2" className="s-h2" />
          <p className="s-texte" style={{ fontSize: 17, lineHeight: 1.6 }}>Votre client choisit la prestation, le barbier s’il veut, puis l’heure. Il reçoit sa confirmation tout de suite, avec un lien pour déplacer ou annuler. Sans compte, sans mot de passe.</p>
          <ul className="s-coches ap-groupe">
            <li><Coche />Vos photos, vos prix, vos horaires d’ouverture</li>
            <li><Coche />Itinéraire et appel en un bouton</li>
            <li><Coche />Après la visite : 5 étoiles vers vos avis Google</li>
          </ul>
          <a href="/design/salon" target="_blank" rel="noopener" className="s-lien-rose">Découvrir une page client type <Fleche taille={14} /></a>
        </div>
        <div className="ap" style={{ display: "flex", justifyContent: "center", minWidth: 0, width: "100%", ["--d" as string]: ".12s" }} aria-hidden="true">
          <Echelle html={CLIENT_TELS} largeur={540} className="s-tels" />
        </div>
      </section>

      {/* 2 bis. Créer ma propre page (noir, écrans qui défilent) */}
      <section id="creer" className="s-creer">
        <div className="halo" />
        <div className="s-creer-in">
          <div className="s-creer-texte ap">
            <Surtitre clair>Créer ma propre page</Surtitre>
            <TitreDegressif texte="Votre page, écran par écran." as="h2" className="s-h2" />
            <p className="s-texte">Voici ce que vivent vos clients : une prestation, un créneau, leur nom, et c’est réservé. Sans compte, sans appli, depuis Google ou Instagram.</p>
            <Capsule rose />
            <div className="indice">Faites glisser les écrans →</div>
          </div>
          <div className="ap" style={{ minWidth: 0, ["--d" as string]: ".1s" }} aria-hidden="true" dangerouslySetInnerHTML={{ __html: ECRANS }} />
        </div>
      </section>

      {/* 5. Métiers */}
      <section className="s-conteneur s-metiers">
        <TitreDegressif texte="Pensé pour les barbiers. Prêt pour votre métier." as="h2" className="s-h2 moyen ap" />
        <div className="s-puces ap-groupe">
          {METIERS_PUCES.map((m, i) => <a key={m.href} href={m.href} className={`s-puce${i === 0 ? " actif" : ""}`}>{m.label}</a>)}
        </div>
        <div className="s-texte ap" style={{ fontSize: 14 }}>Disponible en français, anglais, espagnol, allemand et italien.</div>
        <div className="ap"><BoutonRose /></div>
      </section>

      {/* 6. Prix */}
      <section id="prix" className="s-prix" style={{ scrollMarginTop: 80 }}>
        <div className="s-conteneur s-prix-in">
          <div className="s-entete-section ap" style={{ alignItems: "center" }}>
            <TitreDegressif texte="Un prix, tout compris." as="h2" className="s-h2" />
            <p className="s-texte">Sans engagement, sans commission, sans frais cachés. Vous passez d’une offre à l’autre tout seul quand votre équipe change.</p>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
            <div className="s-carte-prix ap">
              <div className="gauche">
                <div className="offre"><strong>Salon</strong><span className="s-pastille">1 à 3 personnes</span></div>
                <div className="s-montant"><span className="chiffres" data-compte="19.99" data-dec="2">19,99</span><span className="euro">€</span><span className="mois">/ mois</span></div>
                <BoutonRose className="" />
              </div>
              <div className="droite">
                <ul>
                  <li><Coche />Votre page de réservation</li>
                  <li><Coche />Rendez-vous illimités</li>
                  <li><Coche />Rappels et confirmations par e-mail</li>
                  <li><Coche />Agenda gérant et équipe, fichier clients</li>
                </ul>
              </div>
            </div>
            <div className="s-bande-equipe ap">
              <div className="g"><strong>Vous êtes 4 ou plus ?</strong><span>Offre Équipe : un agenda et un lien par membre, passage automatique au prorata.</span></div>
              <div className="d"><b>29,99 €</b><span>/ mois</span></div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 bis. Comparer */}
      <section id="comparer" className="s-conteneur" style={{ paddingTop: 112, paddingBottom: 112, display: "flex", flexDirection: "column", gap: 40 }}>
        <div className="s-entete-section ap">
          <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
            <Surtitre point>Vous changez d’outil ?</Surtitre>
            <TitreDegressif texte="Comparez avant de choisir." as="h2" className="s-h2" />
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

      {/* 6 ter. Questions */}
      <section id="questions" className="s-conteneur" style={{ paddingBottom: 112, scrollMarginTop: 100 }}>
        <div className="s-faq-grille">
          <div className="ap">
            <Surtitre point>Questions fréquentes</Surtitre>
            <TitreDegressif texte="Vos questions." as="h2" className="s-h2" />
            <p className="s-texte">Une autre question ? Écrivez-nous à <a href={`mailto:${CONTACT}`}>{CONTACT}</a>, on répond dans la journée.</p>
          </div>
          <Faq faq={FAQ_ACCUEIL} ouvertes={2} className="ap" />
        </div>
      </section>

      {/* 7. Dernier appel + pied de page */}
      <section className="s-fin" data-defil>
        <div aria-hidden="true" dangerouslySetInnerHTML={{ __html: CERCLES }} style={{ display: "contents" }} />
        <div className="s-fin-cta">
          <TitreDegressif texte="Votre page en ligne ce soir." as="h2" className="s-h1 ap" />
          <p className="ap">Créez votre compte avec Google ou un code par e-mail. Pas de mot de passe à retenir.</p>
          <div className="ap" style={{ width: "100%", display: "flex", justifyContent: "center" }}><Capsule href={INSCRIPTION} /></div>
        </div>
        <PiedDePage />
      </section>
    </main>
  );
}
