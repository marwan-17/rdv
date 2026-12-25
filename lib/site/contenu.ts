import { METIERS } from "@/lib/metiers";

/** Adresse canonique du site (sitemap, liens canoniques, données structurées). */
export const SITE = "https://go-rdv.app";
export const MAJ = "21 décembre 2026";
export const MAJ_ISO = "2026-12-21";
/** Date affichée en pied de page (dernière mise à jour du site). */
export const MAJ_SITE = "24 décembre 2026";
export const RELEVE = "20 décembre 2026";
export const CONTACT = "contact@go-rdv.app";
export const INSCRIPTION = "/connexion";
/** Comptes officiels de Go RDV (pied de page, données structurées). */
export const RESEAUX = [
  { nom: "Instagram", lien: "https://www.instagram.com/go.rdv/" },
  { nom: "Facebook", lien: "https://www.facebook.com/profile.php?id=61597488227900" },
  { nom: "LinkedIn", lien: "https://www.linkedin.com/company/go-rdv" },
  { nom: "YouTube", lien: "https://www.youtube.com/@go-rdv" },
  { nom: "TikTok", lien: "https://www.tiktok.com/@go.rdv" },
] as const;
/** Appli iPhone. Passer enLigne à true quand la fiche s’ouvre en France (Apple attend la validation du statut de commerçant). */
export const APPLI: { enLigne: boolean; lien: string } = { enLigne: false, lien: "https://apps.apple.com/app/go-rdv/id6850359168" };

/** L’entreprise en données structurées : réseaux officiels et fiches d’annuaires en ligne, et distinction avec GOrendezvous (nom proche, autre société). */
export const ORGANISATION = {
  "@type": "Organization", "@id": `${SITE}/#organisation`, name: "Go RDV", alternateName: "go-rdv.app", url: SITE, logo: `${SITE}/icone/go-rdv-512.png`, email: CONTACT,
  description: "Logiciel français de prise de rendez-vous en ligne pour barbiers, coiffeurs, instituts et indépendants, créé en 2026.",
  disambiguatingDescription: "Go RDV (go-rdv.app) est un logiciel français pour barbiers et salons. Sans lien avec GOrendezvous (gorendezvous.com), logiciel canadien pour les professionnels de la santé.",
  sameAs: [...RESEAUX.map((r) => r.lien), "https://www.getapp.com/all-software/a/go-rdv/"],
};

export type QR = { q: string; r: string };

/** Question reprise sur À propos et dans llms.txt. */
export const FAQ_NOM: QR = { q: "Go RDV et GOrendezvous, est-ce la même chose ?", r: "Non. Go RDV (go-rdv.app) est un logiciel français de réservation pour barbiers et salons, créé en 2026. GOrendezvous (gorendezvous.com) est un logiciel canadien pour les professionnels de la santé, créé en 2012. Ce sont deux entreprises différentes, sans lien entre elles." };

/** FAQ de l'accueil (reprise en FAQPage). */
export const FAQ_ACCUEIL: QR[] = [
  { q: "Combien coûte Go RDV ?", r: "Go RDV coûte 19,99 € par mois de 1 à 3 personnes, et 29,99 € par mois dès la 4e. Sans engagement et sans commission sur vos rendez-vous. TVA non applicable." },
  { q: "Y a-t-il un engagement ?", r: "Non. Vous résiliez en ligne depuis votre espace, en 2 clics. L’abonnement s’arrête à la fin du mois déjà payé, sans lettre ni frais." },
  { q: "Mes clients doivent-ils créer un compte ou installer une appli ?", r: "Non. Ils réservent sur votre page, depuis leur téléphone ou leur ordinateur, avec leur prénom, leur téléphone et leur e-mail. Ni compte, ni mot de passe, ni appli." },
  { q: "Combien de temps pour mettre ma page en ligne ?", r: "Quelques minutes. Vous choisissez votre métier (les prestations sont déjà prêtes), vous posez vos horaires et votre équipe, vous payez le premier mois et votre page est publiée." },
  { q: "Comment mes clients trouvent-ils ma page ?", r: "Par votre lien, par exemple go-rdv.app/votre-salon : sur votre fiche Google (lien de réservation), en bio Instagram ou en QR code au comptoir. Go RDV n’est pas une place de marché : vos clients viennent de vos liens." },
  { q: "Mes clients reçoivent-ils un rappel ?", r: "Oui. Ils reçoivent une confirmation par e-mail tout de suite, puis un rappel la veille, avec un lien pour déplacer ou annuler leur rendez-vous." },
  { q: "Je peux gérer toute mon équipe ?", r: "Oui. Chaque membre a son agenda, ses horaires et son propre lien de réservation. Vous l’invitez par e-mail, il se connecte sans mot de passe. De 1 à 3 personnes : 19,99 € ; dès 4 : 29,99 €, le passage se fait tout seul." },
  { q: "Quelle différence avec Planity ?", r: "Planity est une place de marché avec caisse et paiement, sur devis. Go RDV fait une seule chose : votre page de réservation, à prix affiché (19,99 € par mois), sans engagement, et vos clients réservent sans compte." },
];

/* ---------------------------------------------------------------- Métiers */

export type MetierSite = {
  slug: string;       // URL : /barbier
  cle: string;        // clé dans lib/metiers.ts (prestations pré-remplies)
  nom: string;        // « Barbier »
  pour: string;       // surtitre « Pour les barbiers »
  h1: string;
  title: string;      // balise <title>
  qui: string;        // « barbiers » (phrase d'intro)
  unSeul: string;     // « un barbier seul »
  pense: { titre: string; texte: string };
  aLire?: { titre: string; texte: string; lien: string; href: string }; // page liée au métier
};

export const METIERS_SITE: MetierSite[] = [
  { slug: "barbier", cle: "barbier", nom: "Barbier", pour: "Pour les barbiers", h1: "Logiciel de réservation pour barbier.", title: "Logiciel de réservation pour barbier · 19,99 €/mois", qui: "barbiers", unSeul: "un barbier seul",
    pense: { titre: "Pensé pour votre barbier", texte: "Chaque barbier a son agenda et son lien : vos clients choisissent « avec Yanis » ou « peu importe »." },
    aLire: { titre: "Vous prenez vos rendez-vous en DM ?", texte: "Un lien dans la bio et une réponse toute prête suffisent pour arrêter. Nous avons écrit la méthode, avec les messages à copier.", lien: "Arrêter les rendez-vous en DM", href: "/barbier/rendez-vous-en-dm" } },
  { slug: "coiffeur", cle: "coiffure", nom: "Coiffeur", pour: "Pour les salons de coiffure", h1: "Logiciel de réservation pour salon de coiffure.", title: "Logiciel de réservation pour salon de coiffure · 19,99 €/mois", qui: "salons de coiffure", unSeul: "un coiffeur seul",
    pense: { titre: "Pensé pour votre salon de coiffure", texte: "Les durées sont différentes pour une coupe et une couleur : les créneaux se calculent tout seuls." } },
  { slug: "institut-de-beaute", cle: "beaute", nom: "Institut et onglerie", pour: "Pour les instituts et ongleries", h1: "Logiciel de réservation pour institut et onglerie.", title: "Logiciel de réservation pour institut de beauté et onglerie", qui: "instituts et ongleries", unSeul: "une esthéticienne seule",
    pense: { titre: "Pensé pour votre institut", texte: "Soins, épilations, poses : chaque prestation a sa durée, vos clientes réservent la bonne." },
    aLire: { titre: "Vous êtes prothésiste ongulaire ?", texte: "Dépose, remplissage, pose complète : comment régler vos durées, et pour qui Go RDV est fait (ou pas).", lien: "Go RDV pour les prothésistes ongulaires", href: "/institut-de-beaute/prothesiste-ongulaire" } },
  { slug: "sante-bien-etre", cle: "sante", nom: "Santé et bien-être", pour: "Pour les praticiens", h1: "Prise de rendez-vous en ligne pour praticien.", title: "Prise de rendez-vous en ligne pour praticien bien-être", qui: "praticiens", unSeul: "un praticien seul",
    pense: { titre: "Pensé pour votre cabinet", texte: "Ostéopathe, masseur, sophrologue : une page simple pour vos patients, sans compte à créer." } },
  { slug: "coach-sportif", cle: "coach", nom: "Coach sportif", pour: "Pour les coachs sportifs", h1: "Réservation de séances pour coach sportif.", title: "Logiciel de réservation pour coach sportif · 19,99 €/mois", qui: "coachs sportifs", unSeul: "un coach seul",
    pense: { titre: "Pensé pour votre studio", texte: "Séance découverte gratuite, séance individuelle : vos clients réservent leur créneau." } },
];

export function prestationsMetier(cle: string) {
  return (METIERS.find((m) => m.cle === cle)?.prestations ?? []).map((p) => ({
    titre: p.title,
    duree: p.duration_min < 60 ? `${p.duration_min} min` : `${Math.floor(p.duration_min / 60)} h${p.duration_min % 60 ? ` ${p.duration_min % 60}` : ""}`,
    prix: p.price_cents === null ? "À fixer" : p.price_cents === 0 ? "Gratuit" : `${(p.price_cents / 100).toLocaleString("fr-FR")} €`,
  }));
}

/** Pages d'un besoin ou d'une spécialité, rangées sous leur métier (sitemap, plan du site, llms.txt). */
export const PAGES_METIER = [
  { chemin: "/barbier/rendez-vous-en-dm", titre: "Barbier : arrêter les rendez-vous en DM", note: "méthode en 5 étapes et réponses à copier", enLigneLe: "2026-12-24" },
  { chemin: "/institut-de-beaute/prothesiste-ongulaire", titre: "Prothésiste ongulaire", note: "logiciel de rendez-vous, durées par prestation, limites", enLigneLe: "2026-12-24" },
];

/* ---------------------------------------------------------------- Villes */

export type Ville = { slug: string; nom: string; dans: string; region: string; quartiers: string[] };

/** Les 15 plus grandes villes de France (pages « logiciel de rendez-vous à … », pour les gérants). */
export const VILLES: Ville[] = [
  { slug: "paris", nom: "Paris", dans: "à Paris", region: "Île-de-France", quartiers: ["le Marais", "Montmartre", "Belleville", "le Quartier latin", "Batignolles"] },
  { slug: "marseille", nom: "Marseille", dans: "à Marseille", region: "Provence-Alpes-Côte d’Azur", quartiers: ["le Vieux-Port", "le Panier", "Castellane", "la Joliette", "Endoume"] },
  { slug: "lyon", nom: "Lyon", dans: "à Lyon", region: "Auvergne-Rhône-Alpes", quartiers: ["la Presqu’île", "la Croix-Rousse", "la Part-Dieu", "le Vieux Lyon", "la Guillotière"] },
  { slug: "toulouse", nom: "Toulouse", dans: "à Toulouse", region: "Occitanie", quartiers: ["le Capitole", "Saint-Cyprien", "les Carmes", "Compans-Caffarelli", "Saint-Michel"] },
  { slug: "nice", nom: "Nice", dans: "à Nice", region: "Provence-Alpes-Côte d’Azur", quartiers: ["le Vieux-Nice", "Jean-Médecin", "le Port", "Cimiez", "la Libération"] },
  { slug: "nantes", nom: "Nantes", dans: "à Nantes", region: "Pays de la Loire", quartiers: ["Bouffay", "Graslin", "l’île de Nantes", "Chantenay", "Doulon"] },
  { slug: "montpellier", nom: "Montpellier", dans: "à Montpellier", region: "Occitanie", quartiers: ["l’Écusson", "Antigone", "Port Marianne", "Beaux-Arts", "les Arceaux"] },
  { slug: "strasbourg", nom: "Strasbourg", dans: "à Strasbourg", region: "Grand Est", quartiers: ["la Grande Île", "la Petite France", "la Krutenau", "la Neustadt", "la Robertsau"] },
  { slug: "bordeaux", nom: "Bordeaux", dans: "à Bordeaux", region: "Nouvelle-Aquitaine", quartiers: ["Saint-Pierre", "les Chartrons", "Saint-Michel", "la Bastide", "Caudéran"] },
  { slug: "lille", nom: "Lille", dans: "à Lille", region: "Hauts-de-France", quartiers: ["le Vieux-Lille", "Wazemmes", "Vauban", "Moulins", "Fives"] },
  { slug: "rennes", nom: "Rennes", dans: "à Rennes", region: "Bretagne", quartiers: ["le centre historique", "Thabor", "Sainte-Thérèse", "Cleunay", "Villejean"] },
  { slug: "toulon", nom: "Toulon", dans: "à Toulon", region: "Provence-Alpes-Côte d’Azur", quartiers: ["la Haute Ville", "le Mourillon", "Saint-Jean-du-Var", "le Pont-du-Las", "la Rode"] },
  { slug: "reims", nom: "Reims", dans: "à Reims", region: "Grand Est", quartiers: ["le centre-ville", "Clairmarais", "Saint-Remi", "Courlancy", "les Halles du Boulingrin"] },
  { slug: "saint-etienne", nom: "Saint-Étienne", dans: "à Saint-Étienne", region: "Auvergne-Rhône-Alpes", quartiers: ["Jacquard", "Bellevue", "Carnot", "Saint-Roch", "Fauriel"] },
  { slug: "le-havre", nom: "Le Havre", dans: "au Havre", region: "Normandie", quartiers: ["le centre reconstruit", "Saint-François", "Sanvic", "Graville", "les Docks"] },
];

/* ---------------------------------------------------------------- Comparaisons */

export type Cellule = string | { oui: string } | { non: string };
export type Comparaison = {
  slug: string; nom: string; title: string; h1: string; chapoFort: string; chapo: string;
  lignes: [string, Cellule, Cellule][];
  noteReleve: string;
  nous: string[]; eux: string[];
  migration: string[];
  faq: QR[];
  description: string;
};

const ALT_NOUS = ["vous voulez un prix fixe et affiché, sans devis", "vous avez déjà vos clients (Google, Instagram, bouche-à-oreille)", "vous voulez pouvoir arrêter quand vous voulez", "vos clients n’aiment pas créer de compte"];

export const COMPARAISONS: Comparaison[] = [
  {
    slug: "alternative-planity", nom: "Planity", title: "Alternative à Planity : Go RDV, prix affiché", h1: "Alternative à Planity : Go RDV, à prix affiché.",
    description: "Go RDV coûte 19,99 € par mois, sans engagement, et vos clients réservent sans compte. Planity ne publie pas ses tarifs. Le comparatif honnête.",
    chapoFort: "Go RDV coûte 19,99 € par mois, sans engagement, et vos clients réservent sans créer de compte.",
    chapo: "Planity ne publie pas ses tarifs. Il est fait pour les salons qui veulent une place de marché, une caisse et le paiement ; Go RDV, pour ceux qui veulent seulement leur page de réservation, simplement.",
    lignes: [
      ["Prix", "19,99 € / mois (1 à 3 personnes), 29,99 € dès 4", "Non publié, sur devis"],
      ["Engagement", "Sans engagement", "Sans engagement (selon Planity)"],
      ["Résiliation", "En ligne, en 2 clics", "Modalités à demander au conseiller"],
      ["Compte client pour réserver", { oui: "Non, le client réserve sans compte" }, { non: "Oui, compte Planity" }],
      ["Rappels", "E-mail la veille", "SMS (300 par mois inclus)"],
      ["Place de marché (nouveaux clients)", { non: "Non, vos clients viennent de vos liens" }, { oui: "Oui, appli et site Planity" }],
      ["Caisse et paiement", { non: "Non" }, { oui: "Oui" }],
      ["Mise en place", "Seul, en quelques minutes", "Avec un conseiller"],
    ],
    noteReleve: "Informations Planity relevées sur info.planity.com/tarifs le 23 décembre 2026.",
    nous: ALT_NOUS,
    eux: ["vous voulez être visible sur une place de marché", "vous avez besoin d’une caisse et du paiement en ligne", "vous voulez des rappels par SMS", "un accompagnement par un conseiller vous rassure"],
    migration: ["Créez votre page Go RDV : métier, horaires, prestations.", "Remplacez le lien de réservation sur votre fiche Google et votre bio Instagram.", "Résiliez Planity une fois vos derniers rendez-vous passés, et gardez une preuve écrite."],
    faq: [
      { q: "Planity est-il payant ?", r: "Oui. Planity ne publie pas ses tarifs : le prix se fixe sur devis avec un conseiller." },
      { q: "Peut-on passer de Planity à Go RDV ?", r: "Oui. Vous créez votre page Go RDV, vous remplacez le lien de réservation sur votre fiche Google et votre Instagram, puis vous résiliez Planity. Planity annonce des abonnements sans engagement : demandez la marche à suivre à votre conseiller." },
      { q: "Go RDV prend-il une commission ?", r: "Non. Vous payez 19,99 € ou 29,99 € par mois, quel que soit le nombre de rendez-vous." },
      { q: "Mes clients doivent-ils télécharger une appli ?", r: "Non. Ils réservent sur votre page, depuis leur téléphone ou leur ordinateur, sans compte." },
    ],
  },
  {
    slug: "alternative-booksy", nom: "Booksy", title: "Alternative à Booksy : Go RDV à 19,99 €/mois", h1: "Alternative à Booksy : Go RDV.",
    description: "Go RDV coûte 19,99 € par mois, sans engagement ni commission. Booksy coûte 59 € HT par mois et fait plus de choses. Le comparatif.",
    chapoFort: "Go RDV coûte 19,99 € par mois, sans engagement ni commission, et vos clients réservent sans compte.",
    chapo: "Booksy coûte 59 € HT par mois et fait plus de choses : place de marché, paiements, marketing.",
    lignes: [
      ["Prix", "19,99 € / mois (1 à 3 personnes)", "59 € HT / mois + 10 € HT par membre"],
      ["Engagement", "Non", "Non (selon Booksy)"],
      ["Commission nouveaux clients", "Non", "Non (selon Booksy)"],
      ["Place de marché", { non: "Non" }, { oui: "Oui, appli Booksy" }],
      ["Paiement en ligne", { non: "Non" }, { oui: "Oui, avec frais par transaction" }],
      ["Compte client pour réserver", { oui: "Non, le client réserve sans compte" }, "Via l’appli ou le site Booksy"],
    ],
    noteReleve: `Informations Booksy relevées sur biz.booksy.com le ${RELEVE}.`,
    nous: ALT_NOUS,
    eux: ["vous voulez être visible dans l’appli Booksy", "vous voulez encaisser en ligne", "vous voulez des outils marketing intégrés"],
    migration: ["Créez votre page Go RDV : métier, horaires, prestations.", "Remplacez le lien Booksy sur votre fiche Google et votre Instagram.", "Annulez Booksy une fois vos derniers rendez-vous passés."],
    faq: [
      { q: "Booksy est-il sans engagement ?", r: "D’après sa page tarifs, oui : l’abonnement Booksy est mensuel et annulable à tout moment." },
      { q: "Pourquoi Go RDV est-il moins cher ?", r: "Parce qu’il fait moins : pas de place de marché ni de paiement, seulement votre page de réservation et votre agenda." },
    ],
  },
  {
    slug: "alternative-treatwell", nom: "Treatwell", title: "Alternative à Treatwell : Go RDV, sans commission", h1: "Alternative à Treatwell : Go RDV.",
    description: "Go RDV coûte 19,99 € par mois, sans commission. Treatwell est une place de marché qui prend une commission sur les nouveaux clients. Le comparatif.",
    chapoFort: "Go RDV coûte 19,99 € par mois, sans engagement ni commission, et vos clients réservent sans compte.",
    chapo: "Treatwell est d’abord une place de marché : il vous amène des clients, et prend une commission sur ceux-là.",
    lignes: [
      ["Prix", "19,99 € / mois", "Non publié"],
      ["Commission nouveaux clients", "Non", "25 % sur les clients venus de la place de marché"],
      ["Engagement", "Non", "Selon votre contrat (non publié)"],
      ["Place de marché", { non: "Non" }, { oui: "Oui, Treatwell" }],
      ["Compte client pour réserver", { oui: "Non, le client réserve sans compte" }, "Via l’appli ou le site Treatwell"],
    ],
    noteReleve: `Informations Treatwell relevées le ${RELEVE} à partir de sources publiques.`,
    nous: ALT_NOUS,
    eux: ["vous voulez trouver de nouveaux clients", "une commission sur ces clients ne vous gêne pas", "vous voulez le prépaiement en ligne"],
    migration: ["Créez votre page Go RDV.", "Partagez votre lien Go RDV avec vos clients fidèles.", "Gardez ou arrêtez Treatwell selon votre besoin de nouveaux clients."],
    faq: [
      { q: "Treatwell prend-il une commission ?", r: "Oui, sur les nouveaux clients venus par sa place de marché (25 % selon les sources consultées). Pas sur vos clients fidèles." },
      { q: "Go RDV prend-il une commission ?", r: "Non, jamais. Vous payez 19,99 € ou 29,99 € par mois." },
    ],
  },
  {
    slug: "alternative-fresha", nom: "Fresha", title: "Alternative à Fresha : Go RDV, prix fixe", h1: "Alternative à Fresha : Go RDV.",
    description: "Go RDV coûte 19,99 € par mois pour 1 à 3 personnes. Fresha facture 18,95 € HT en solo et 12,95 € HT par membre en équipe. Le comparatif.",
    chapoFort: "Go RDV coûte 19,99 € par mois, sans engagement ni commission, et vos clients réservent sans compte.",
    chapo: "Fresha facture un abonnement par membre réservable, hors TVA, et des frais sur les paiements qu’il encaisse.",
    lignes: [
      ["Prix", "19,99 € / mois (1 à 3 personnes)", "18,95 € HT / mois (1 personne), 12,95 € HT / membre en équipe"],
      ["Commission nouveaux clients", "Non", "Pas en France pour l’instant (selon Fresha)"],
      ["Paiement en ligne", { non: "Non" }, { oui: "Oui, avec frais par transaction" }],
      ["Place de marché", { non: "Non" }, { oui: "Oui, Fresha" }],
      ["Compte client pour réserver", { oui: "Non, le client réserve sans compte" }, "Via l’appli ou le site Fresha"],
    ],
    noteReleve: "Informations Fresha relevées sur fresha.com/fr/pricing et le centre d’aide Fresha le 22 décembre 2026.",
    nous: ALT_NOUS,
    eux: ["vous encaissez beaucoup en ligne ou au terminal", "vous voulez apparaître sur la place de marché Fresha", "vous avez besoin d’une caisse"],
    migration: ["Créez votre page Go RDV.", "Remplacez votre lien Fresha sur Google et Instagram.", "Arrêtez Fresha une fois vos derniers rendez-vous passés."],
    faq: [
      { q: "Fresha est-il gratuit ?", r: "Non. En France, Fresha affiche 18,95 € HT par mois en solo et 12,95 € HT par membre en équipe, plus des frais sur les paiements." },
      { q: "Go RDV fait-il la caisse ?", r: "Non. Go RDV fait la réservation et l’agenda, pas l’encaissement." },
    ],
  },
];

/* ---------------------------------------------------------------- Blog */

export type ArticleBlog = { slug: string; titre: string; extrait: string; categorie: string; date: string; dateIso: string; lecture: string; image: string; alt: string; maj?: { texte: string; iso: string } };

/** Image de couverture d'un article (1600 × 900, dans public/images/blog). */
export const couvertureBlog = (slug: string) => `/images/blog/${slug}.jpg`;

/** Articles du blog, du plus récent au plus ancien. */
export const ARTICLES: ArticleBlog[] = [
  { slug: "resilier-logiciel-reservation", titre: "Résilier son logiciel de réservation : les règles à connaître", extrait: "Engagement, préavis, reconduction : ce qui s’applique quand on est un salon, et comment résilier proprement.", categorie: "Gestion", date: "28 décembre 2026", dateIso: "2026-12-28", lecture: "5 min", image: couvertureBlog("resilier-logiciel-reservation"), alt: "Une lettre de résiliation avec la mention « Envoyé » et une date de préavis entourée" },
  { slug: "bouton-reserver-instagram", titre: "Ajouter un lien de réservation sur Instagram : le guide 2027", extrait: "Bio, stories, bouton « Réserver » : ce qui marche, ce qui demande un partenaire de Meta, et comment faire en 5 minutes.", categorie: "Réseaux", date: "27 décembre 2026", dateIso: "2026-12-27", lecture: "4 min", image: couvertureBlog("bouton-reserver-instagram"), alt: "Un profil Instagram de barbier avec un lien de réservation dans la bio" },
  { slug: "rappel-rendez-vous-sms-ou-email", titre: "Rappels de rendez-vous : SMS ou e-mail, que choisir ?", extrait: "Ce que coûte chaque rappel, ce qui est vraiment lu, et ce qui suffit pour un salon de quartier.", categorie: "Gestion", date: "26 décembre 2026", dateIso: "2026-12-26", lecture: "4 min", image: couvertureBlog("rappel-rendez-vous-sms-ou-email"), alt: "Une bulle de SMS et un e-mail de rappel côte à côte" },
  { slug: "prix-booksy", titre: "Prix de Booksy en 2027 : abonnement, membres et frais", extrait: "59 € HT par mois, 10 € HT par membre, frais de paiement : le calcul complet pour un salon de 1 à 6 personnes.", categorie: "Prix", date: "25 décembre 2026", dateIso: "2026-12-25", lecture: "4 min", image: couvertureBlog("prix-booksy"), alt: "Une facture mensuelle avec l’abonnement et les membres en plus" },
  { slug: "planity-avis", titre: "Planity : avis des salons et des clients en 2027", extrait: "4,5/5 sur Trustpilot, 4,7/5 sur l’App Store : ce que les salons apprécient, ce qui revient dans les critiques, et pour qui Planity est fait.", categorie: "Comparer", date: "24 décembre 2026", dateIso: "2026-12-24", lecture: "4 min", image: couvertureBlog("planity-avis"), alt: "Deux cartes de notes : 4,5 sur 5 sur Trustpilot et 4,7 sur 5 sur l’App Store" },
  { slug: "fresha-gratuit", titre: "Fresha est-il vraiment gratuit en 2027 ?", extrait: "Non : un abonnement par mois (par membre en équipe) et des frais de paiement. Les prix en France, et le calcul pour un salon.", categorie: "Prix", date: "24 décembre 2026", dateIso: "2026-12-24", lecture: "4 min", image: couvertureBlog("fresha-gratuit"), alt: "Une étiquette « Gratuit » barrée, remplacée par un abonnement mensuel" },
  { slug: "planity-ou-booksy", titre: "Planity ou Booksy : lequel choisir pour un petit salon ?", extrait: "Prix, engagement, place de marché, caisse : le comparatif point par point, et une troisième option si vous voulez juste réserver.", maj: { texte: "23 décembre 2026", iso: "2026-12-23" }, categorie: "Comparer", date: "23 décembre 2026", dateIso: "2026-12-23", lecture: "5 min", image: couvertureBlog("planity-ou-booksy"), alt: "Deux cartes face à face, une balance au milieu" },
  { slug: "meilleur-logiciel-reservation-coiffeur", titre: "Les meilleurs logiciels de réservation pour coiffeur en 2027", extrait: "Planity, Booksy, Treatwell, Fresha, Go RDV : prix, commissions et pour quel salon chacun est fait.", categorie: "Comparer", date: "22 décembre 2026", dateIso: "2026-12-22", lecture: "6 min", image: couvertureBlog("meilleur-logiciel-reservation-coiffeur"), alt: "Cinq cartes de logiciels alignées comme un podium" },
  { slug: "prix-planity", titre: "Planity prix 2027\u00a0: combien coûte l’abonnement par mois\u00a0?", extrait: "Planity n’affiche pas ses tarifs. Les 3 formules, ce qui est inclus, les questions à poser et comment comparer.", maj: { texte: "23 décembre 2026", iso: "2026-12-23" }, categorie: "Prix", date: "21 décembre 2026", dateIso: "2026-12-21", lecture: "5 min", image: couvertureBlog("prix-planity"), alt: "Une étiquette de prix « Sur devis » à côté d’une étiquette « 19,99 € par mois »" },
  { slug: "logiciel-reservation-gratuit-salon", titre: "Logiciel de réservation gratuit pour salon : où est le piège ?", extrait: "Commissions, options payantes, outils pas faits pour un salon : comment calculer ce que « gratuit » coûte vraiment sur un an.", categorie: "Prix", date: "21 décembre 2026", dateIso: "2026-12-21", lecture: "5 min", image: couvertureBlog("logiciel-reservation-gratuit-salon"), alt: "Une étiquette « 0 € » avec des petites lignes vues à la loupe" },
  { slug: "rendez-vous-non-honores-salon", titre: "Rendez-vous non honorés : 7 façons d’en finir avec les lapins", extrait: "Rappel la veille, annulation en un clic, liste d’attente : les gestes simples qui remplissent le fauteuil.", categorie: "Gestion", date: "21 décembre 2026", dateIso: "2026-12-21", lecture: "6 min", image: couvertureBlog("rendez-vous-non-honores-salon"), alt: "Un créneau de l’agenda barré « Absent » à côté d’un e-mail de rappel" },
  { slug: "changer-logiciel-reservation", titre: "Changer de logiciel de réservation sans perdre ses clients", extrait: "Le bon moment, les liens à remplacer partout et quoi dire à vos clients : le plan en 6 étapes.", categorie: "Gestion", date: "21 décembre 2026", dateIso: "2026-12-21", lecture: "5 min", image: couvertureBlog("changer-logiciel-reservation"), alt: "Un ancien lien de réservation barré, remplacé par un nouveau lien" },
  { slug: "avis-google-salon", titre: "Comment obtenir plus d’avis Google pour son salon", extrait: "Le bon moment pour demander, le lien direct, et ce qui est interdit (et sanctionné) en France.", categorie: "Google", date: "21 décembre 2026", dateIso: "2026-12-21", lecture: "5 min", image: couvertureBlog("avis-google-salon"), alt: "Une carte d’avis Google avec cinq étoiles" },
  { slug: "prix-logiciel-reservation-salon", titre: "Combien coûte un logiciel de réservation pour salon en 2027 ?", extrait: "Abonnement, commissions, frais de paiement : comment calculer le vrai prix avant de signer.", categorie: "Prix", date: "20 décembre 2026", dateIso: "2026-12-20", lecture: "4 min", image: couvertureBlog("prix-logiciel-reservation-salon"), alt: "Une calculette qui additionne abonnement, commissions et frais de paiement" },
  { slug: "bouton-reserver-google", titre: "Comment ajouter un bouton Réserver sur sa fiche Google ?", extrait: "Étape par étape, en 5 minutes : votre lien de réservation sur Google Maps et dans la recherche.", categorie: "Google", date: "20 décembre 2026", dateIso: "2026-12-20", lecture: "3 min", image: couvertureBlog("bouton-reserver-google"), alt: "Une fiche Google sur téléphone avec un bouton « Réserver »" },
];

/** Données d'un article par son slug (pour les pages d'article). */
export const article = (slug: string) => ARTICLES.find((a) => a.slug === slug)!;

/*
 * Sortie programmée : un article n'est visible (blog, page, sitemap, llms.txt) qu'à partir de sa date,
 * à 6 h UTC (7 h à Paris en hiver, 8 h en été). Les pages du blog se rafraîchissent chaque heure,
 * et la tâche /api/cron/indexnow les rafraîchit à l'heure de sortie puis prévient les moteurs.
 */
export const sortieArticle = (a: ArticleBlog) => new Date(`${a.dateIso}T06:00:00Z`);
/** Sur les aperçus Vercel (pas en production), tous les articles sont visibles pour relecture. */
const APERCU = process.env.VERCEL_ENV === "preview";
export const estPublie = (a: ArticleBlog, maintenant = new Date()) => APERCU || sortieArticle(a) <= maintenant;
export const articlesPublies = (maintenant = new Date()) => ARTICLES.filter((a) => estPublie(a, maintenant));

/* ---------------------------------------------------------------- Pages (sitemap, plan du site, llms.txt) */

export type PageSite = { chemin: string; titre: string; groupe: "Go RDV" | "Comparer" | "Métiers" | "Villes" | "Blog" | "Légal"; priorite: number; /** Jour de mise en ligne (AAAA-MM-JJ), obligatoire pour toute nouvelle page : elle est alors envoyée à Bing (lib/site/indexnow.ts). */ enLigneLe?: string };

/** Toutes les pages publiées à cet instant (pages fixes + articles déjà sortis). */
export function pagesSite(maintenant = new Date()): PageSite[] {
  const blog = articlesPublies(maintenant).map((a) => ({ chemin: `/blog/${a.slug}`, titre: a.titre, groupe: "Blog" as const, priorite: 0.7 }));
  const i = PAGES.findIndex((p) => p.chemin === "/blog");
  return [...PAGES.slice(0, i + 1), ...blog, ...PAGES.slice(i + 1)];
}

/** Pages fixes du site (sans les articles du blog : voir pagesSite). */
export const PAGES: PageSite[] = [
  { chemin: "/", titre: "Accueil", groupe: "Go RDV", priorite: 1 },
  { chemin: "/tarifs", titre: "Tarifs", groupe: "Go RDV", priorite: 0.9 },
  { chemin: "/a-propos", titre: "À propos", groupe: "Go RDV", priorite: 0.5 },
  { chemin: "/contact", titre: "Contact", groupe: "Go RDV", priorite: 0.5 },
  { chemin: "/comparer", titre: "Comparer", groupe: "Comparer", priorite: 0.8 },
  ...COMPARAISONS.map((c) => ({ chemin: `/${c.slug}`, titre: `Alternative à ${c.nom}`, groupe: "Comparer" as const, priorite: c.slug === "alternative-planity" ? 0.9 : 0.8 })),
  { chemin: "/comparatif/logiciels-reservation-barbier", titre: "Logiciels barbier 2027", groupe: "Comparer", priorite: 0.8 },
  { chemin: "/comparatif/logiciel-reservation-moins-de-20-euros", titre: "Logiciels de réservation à moins de 20 € par mois", groupe: "Comparer", priorite: 0.8, enLigneLe: "2026-12-23" },
  { chemin: "/comparatif/go-rdv-ou-gorendezvous", titre: "Go RDV ou GOrendezvous", groupe: "Comparer", priorite: 0.6, enLigneLe: "2026-12-23" },
  { chemin: "/migrer-depuis-kiute-wavy", titre: "Kiute et Wavy", groupe: "Comparer", priorite: 0.6 },
  ...METIERS_SITE.map((m) => ({ chemin: `/${m.slug}`, titre: m.nom, groupe: "Métiers" as const, priorite: 0.8 })),
  ...PAGES_METIER.map((p) => ({ chemin: p.chemin, titre: p.titre, groupe: "Métiers" as const, priorite: 0.8, enLigneLe: p.enLigneLe })),
  { chemin: "/villes", titre: "Toutes les villes", groupe: "Villes", priorite: 0.7 },
  ...VILLES.map((v) => ({ chemin: `/logiciel-rendez-vous/${v.slug}`, titre: `Logiciel de rendez-vous ${v.dans}`, groupe: "Villes" as const, priorite: 0.7 })),
  { chemin: "/blog", titre: "Blog", groupe: "Blog", priorite: 0.7 },
  // Les articles sont ajoutés par pagesSite(), selon leur date de sortie.
  { chemin: "/mentions-legales", titre: "Mentions légales", groupe: "Légal", priorite: 0.2 },
  { chemin: "/cgv", titre: "CGV", groupe: "Légal", priorite: 0.2 },
  { chemin: "/confidentialite", titre: "Confidentialité", groupe: "Légal", priorite: 0.2 },
  { chemin: "/plan-du-site", titre: "Plan du site", groupe: "Légal", priorite: 0.3 },
];
