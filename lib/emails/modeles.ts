import { fmtDayLong, fmtHour, fmtPrice } from "@/lib/time";
import { BRAND } from "@/lib/config";
import {
  blocCode, bouton, doublePilule, encadre, enveloppe, esc, paragraphe, recap, surtitre, titreDegressif, type Email,
} from "./layout";

/*
 * Tous les e-mails du produit. Chaque fonction renvoie l'objet, le HTML et
 * une version texte (lue par certaines messageries et les filtres anti-spam).
 * L'envoi (Brevo) est branché en phase 5 ; le code de connexion est envoyé
 * par Supabase avec le modèle `supabase/templates/`.
 */

export type Salon = { nom: string; adresse?: string; telephone?: string };
export type Rdv = { debut: Date | string; prestation: string; membre: string; prix?: number | null; dureeMin?: number };

const jourMaj = (d: Date | string) => {
  const j = fmtDayLong(d);
  return j.charAt(0).toUpperCase() + j.slice(1);
};

function lignesRdv(salon: Salon, rdv: Rdv): [string, string][] {
  const l: [string, string][] = [["Prestation", rdv.prestation], ["Avec", rdv.membre]];
  if (rdv.dureeMin) l.push(["Durée", `${rdv.dureeMin} min`]);
  if (rdv.prix != null) l.push(["Prix", fmtPrice(rdv.prix)]);
  if (salon.adresse) l.push(["Adresse", salon.adresse]);
  return l;
}

function piedClient(salon: Salon): string {
  return `${esc(salon.nom)}${salon.telephone ? ` · ${esc(salon.telephone)}` : ""}<br>Rendez-vous pris en ligne avec ${esc(BRAND)}.`;
}

const piedPro = `${esc(BRAND)} · la prise de rendez-vous simple pour votre salon.`;

// ---------------------------------------------------------------------
// Clients
// ---------------------------------------------------------------------

/** Code demandé à la première réservation d'un client (anti-robots). */
export function codeReservation(p: { salon: Salon; code: string }): Email {
  const corps = [
    surtitre(p.salon.nom),
    titreDegressif("Votre code."),
    paragraphe("Tapez ce code sur la page de réservation pour confirmer votre rendez-vous. Il est valable 15 minutes.", { gris: true }),
    blocCode(p.code),
    paragraphe("Vous n'avez rien demandé ? Ignorez cet e-mail : aucun rendez-vous n'est pris sans ce code.", { gris: true, taille: 12, marge: 0 }),
  ].join("");
  return {
    sujet: `${p.code} est votre code pour ${p.salon.nom}`,
    html: enveloppe({ apercu: `Code : ${p.code}. Valable 15 minutes.`, corps, pied: piedClient(p.salon) }),
    texte: `Votre code pour confirmer votre rendez-vous chez ${p.salon.nom} : ${p.code} (valable 15 minutes).`,
  };
}

/** Confirmation envoyée au client juste après la réservation. */
export function confirmationRdv(p: { salon: Salon; rdv: Rdv; lienGestion: string; lienAgenda?: string }): Email {
  const { salon, rdv } = p;
  const sujet = `C'est réservé : ${jourMaj(rdv.debut).toLowerCase()} à ${fmtHour(rdv.debut)} chez ${salon.nom}`;
  const corps = [
    surtitre(salon.nom),
    titreDegressif("C'est réservé."),
    paragraphe("Votre rendez-vous est confirmé. À bientôt !", { gris: true }),
    recap(fmtHour(rdv.debut), jourMaj(rdv.debut), lignesRdv(salon, rdv)),
    p.lienAgenda ? bouton("Ajouter à mon agenda", p.lienAgenda, "blanc") : "",
    doublePilule("Un empêchement ?", "", "Modifier ou annuler", p.lienGestion),
    paragraphe("Merci de prévenir au plus tôt : le créneau pourra servir à quelqu'un d'autre.", { gris: true, taille: 13, marge: 0 }),
  ].join("");
  const texte = `C'est réservé chez ${salon.nom}.
${jourMaj(rdv.debut)} à ${fmtHour(rdv.debut)} · ${rdv.prestation} avec ${rdv.membre}${rdv.prix != null ? ` · ${fmtPrice(rdv.prix)}` : ""}
${salon.adresse ?? ""}

Modifier ou annuler : ${p.lienGestion}`;
  return { sujet, html: enveloppe({ apercu: `${rdv.prestation} avec ${rdv.membre}. Modifier ou annuler en un clic.`, corps, pied: piedClient(salon) }), texte };
}

/** Rappel envoyé au client la veille du rendez-vous. */
export function rappelVeille(p: { salon: Salon; rdv: Rdv; lienGestion: string; lienItineraire?: string }): Email {
  const { salon, rdv } = p;
  const sujet = `Rappel : demain à ${fmtHour(rdv.debut)} chez ${salon.nom}`;
  const corps = [
    surtitre(salon.nom),
    titreDegressif("À demain !"),
    paragraphe(`Petit rappel de votre rendez-vous de demain avec ${esc(rdv.membre)}.`, { gris: true }),
    recap(fmtHour(rdv.debut), jourMaj(rdv.debut), lignesRdv(salon, rdv)),
    p.lienItineraire ? bouton("Itinéraire", p.lienItineraire, "blanc") : "",
    doublePilule("Vous ne pouvez plus venir ?", "", "Modifier ou annuler", p.lienGestion),
  ].join("");
  const texte = `Rappel : demain à ${fmtHour(rdv.debut)} chez ${salon.nom} (${rdv.prestation} avec ${rdv.membre}).
Modifier ou annuler : ${p.lienGestion}`;
  return { sujet, html: enveloppe({ apercu: `${rdv.prestation} avec ${rdv.membre}, ${salon.adresse ?? ""}`, corps, pied: piedClient(salon) }), texte };
}

/** Le client a déplacé son rendez-vous (nouvelle confirmation). */
export function rdvModifie(p: { salon: Salon; rdv: Rdv; ancienDebut: Date | string; lienGestion: string }): Email {
  const { salon, rdv } = p;
  const sujet = `Rendez-vous déplacé : ${jourMaj(rdv.debut).toLowerCase()} à ${fmtHour(rdv.debut)}`;
  const corps = [
    surtitre(salon.nom),
    titreDegressif("C'est noté."),
    paragraphe(`Votre rendez-vous du ${esc(fmtDayLong(p.ancienDebut))} à ${esc(fmtHour(p.ancienDebut))} est remplacé par :`, { gris: true }),
    recap(fmtHour(rdv.debut), jourMaj(rdv.debut), lignesRdv(salon, rdv)),
    bouton("Modifier ou annuler", p.lienGestion, "blanc"),
  ].join("");
  const texte = `Votre rendez-vous chez ${salon.nom} est déplacé au ${fmtDayLong(rdv.debut)} à ${fmtHour(rdv.debut)}.
Modifier ou annuler : ${p.lienGestion}`;
  return { sujet, html: enveloppe({ apercu: `Nouveau créneau : ${fmtDayLong(rdv.debut)} à ${fmtHour(rdv.debut)}.`, corps, pied: piedClient(salon) }), texte };
}

/** Le rendez-vous est annulé (par le client ou par le salon). */
export function rdvAnnule(p: { salon: Salon; rdv: Rdv; parLeSalon?: boolean; lienReserver: string }): Email {
  const { salon, rdv } = p;
  const sujet = `Rendez-vous annulé chez ${salon.nom}`;
  const corps = [
    surtitre(salon.nom),
    titreDegressif("Rendez-vous annulé."),
    paragraphe(
      p.parLeSalon
        ? `${esc(salon.nom)} a dû annuler votre rendez-vous du ${esc(fmtDayLong(rdv.debut))} à ${esc(fmtHour(rdv.debut))}. Toutes nos excuses.`
        : `Votre rendez-vous du ${esc(fmtDayLong(rdv.debut))} à ${esc(fmtHour(rdv.debut))} est bien annulé. Merci d'avoir prévenu.`,
      { gris: true },
    ),
    bouton("Reprendre rendez-vous", p.lienReserver),
  ].join("");
  const texte = `Votre rendez-vous du ${fmtDayLong(rdv.debut)} à ${fmtHour(rdv.debut)} chez ${salon.nom} est annulé.
Reprendre rendez-vous : ${p.lienReserver}`;
  return { sujet, html: enveloppe({ apercu: "Reprenez rendez-vous quand vous voulez.", corps, pied: piedClient(salon) }), texte };
}

// ---------------------------------------------------------------------
// Équipe (gérant et barbiers)
// ---------------------------------------------------------------------

/** Alerte au membre concerné (et au gérant) : nouveau rendez-vous pris en ligne. */
export function nouveauRdvMembre(p: { salon: Salon; rdv: Rdv; client: string; telephone: string; lienAgenda: string }): Email {
  const { rdv } = p;
  const sujet = `Nouveau rendez-vous : ${p.client}, ${fmtDayLong(rdv.debut)} à ${fmtHour(rdv.debut)}`;
  const corps = [
    surtitre(`${p.salon.nom} · nouveau rendez-vous`),
    titreDegressif(p.client),
    paragraphe(`${esc(rdv.prestation)} avec ${esc(rdv.membre)}, réservé en ligne.`, { gris: true }),
    recap(fmtHour(rdv.debut), jourMaj(rdv.debut), [["Téléphone", p.telephone], ...lignesRdv({ nom: p.salon.nom }, rdv).filter(([k]) => k !== "Avec")]),
    bouton("Voir dans l'agenda", p.lienAgenda),
  ].join("");
  const texte = `Nouveau rendez-vous : ${p.client} (${p.telephone}), ${fmtDayLong(rdv.debut)} à ${fmtHour(rdv.debut)}, ${rdv.prestation} avec ${rdv.membre}.
Agenda : ${p.lienAgenda}`;
  return { sujet, html: enveloppe({ apercu: `${rdv.prestation} avec ${rdv.membre}`, corps, pied: piedPro }), texte };
}

/** Alerte au membre : un client a annulé, le créneau est libéré. */
export function annulationMembre(p: { salon: Salon; rdv: Rdv; client: string; lienAgenda: string }): Email {
  const { rdv } = p;
  const sujet = `Annulation : ${p.client}, ${fmtDayLong(rdv.debut)} à ${fmtHour(rdv.debut)}`;
  const corps = [
    surtitre(`${p.salon.nom} · annulation`),
    titreDegressif("Créneau libéré."),
    paragraphe(`${esc(p.client)} a annulé son rendez-vous (${esc(rdv.prestation)} avec ${esc(rdv.membre)}). Le créneau est de nouveau réservable en ligne.`, { gris: true }),
    recap(fmtHour(rdv.debut), jourMaj(rdv.debut), []),
    bouton("Voir dans l'agenda", p.lienAgenda),
  ].join("");
  const texte = `${p.client} a annulé son rendez-vous du ${fmtDayLong(rdv.debut)} à ${fmtHour(rdv.debut)}. Le créneau est libéré.`;
  return { sujet, html: enveloppe({ apercu: "Le créneau est de nouveau réservable.", corps, pied: piedPro }), texte };
}

/** Invitation d'un membre par le gérant (lien valable 7 jours). */
export function invitationEquipe(p: { salon: Salon; gerant: string; prenom: string; email: string; lien: string }): Email {
  const sujet = `${p.gerant} vous invite sur l'agenda de ${p.salon.nom}`;
  const corps = [
    surtitre(p.salon.nom),
    titreDegressif(`Bienvenue ${p.prenom}.`),
    paragraphe(`${esc(p.gerant)} vous a ajouté à l'équipe de <strong>${esc(p.salon.nom)}</strong>. Vous verrez vos rendez-vous sur votre téléphone, et vous recevrez une alerte à chaque nouvelle réservation.`, { gris: true }),
    bouton("Rejoindre l'équipe", p.lien),
    encadre(`Connectez-vous avec <strong>${esc(p.email)}</strong> (Google ou code par e-mail). Avec une autre adresse, l'invitation ne fonctionnera pas.`),
    paragraphe("Ce lien est valable 7 jours. Passé ce délai, demandez à votre gérant de vous renvoyer l'invitation.", { gris: true, taille: 13, marge: 0 }),
  ].join("");
  const texte = `${p.gerant} vous invite sur l'agenda de ${p.salon.nom}.
Rejoindre l'équipe (valable 7 jours) : ${p.lien}
Connectez-vous avec ${p.email}.`;
  return { sujet, html: enveloppe({ apercu: "Vos rendez-vous sur votre téléphone, sans mot de passe.", corps, pied: piedPro }), texte };
}

/** Code de connexion (version envoyée par l'appli si un jour on ne passe plus par Supabase). */
export function codeConnexion(p: { code: string; lien: string; base?: string; lienCopier?: string }): Email {
  const corps = [
    surtitre("Connexion"),
    titreDegressif("Votre code."),
    paragraphe("Tapez ce code sur l'écran de connexion. Il est valable 1 heure.", { gris: true }),
    blocCode(p.code),
    // Un e-mail ne peut pas copier (pas de JavaScript) : le bouton ouvre une mini-page go-rdv.app/code qui copie.
    p.lienCopier ? bouton("Copier le code", p.lienCopier, "blanc") : "",
    paragraphe("Ou, depuis cet appareil :", { gris: true, taille: 14, marge: 10 }),
    bouton("Me connecter directement", p.lien),
    paragraphe("Vous n'avez rien demandé ? Ignorez cet e-mail : personne ne peut se connecter sans ce code.", { gris: true, taille: 12, marge: 0 }),
  ].join("");
  return {
    sujet: `${p.code} est votre code de connexion`,
    html: enveloppe({ apercu: `Code : ${p.code}. Valable 1 heure.`, corps, pied: piedPro, base: p.base }),
    texte: `Votre code de connexion : ${p.code} (valable 1 heure).\nOu : ${p.lien}`,
  };
}

// ---------------------------------------------------------------------
// Abonnement
// ---------------------------------------------------------------------

const MENTION_TVA = "TVA non applicable, art. 293 B du CGI.";

/** Paiement de l'abonnement reçu (1er paiement : la page est en ligne). */
export function paiementRecu(p: { salon: Salon; offre: "Salon" | "Équipe"; montant: number; premier: boolean; lienPage: string; lienFacture: string }): Email {
  const sujet = p.premier ? `Votre page ${p.salon.nom} est en ligne` : `Paiement reçu : ${fmtPrice(p.montant)}`;
  const corps = [
    surtitre(`${p.salon.nom} · abonnement`),
    titreDegressif(p.premier ? "Votre page est en ligne." : "Paiement reçu."),
    paragraphe(p.premier
      ? "Merci ! Vos clients peuvent réserver dès maintenant. Partagez votre lien sur Instagram, WhatsApp et votre fiche Google."
      : "Merci, votre abonnement continue sans interruption.", { gris: true }),
    recap(fmtPrice(p.montant), "par mois", [["Offre", p.offre === "Salon" ? "Salon, 1 à 3 barbiers" : "Équipe, dès 4 barbiers"], ["TVA", "Non applicable"]]),
    p.premier ? bouton("Voir ma page", p.lienPage) : "",
    bouton("Télécharger la facture", p.lienFacture, "blanc"),
    paragraphe(MENTION_TVA, { gris: true, taille: 12, marge: 0 }),
  ].join("");
  return { sujet, html: enveloppe({ apercu: p.premier ? "Vos clients peuvent réserver dès maintenant." : "Votre facture est disponible.", corps, pied: piedPro }), texte: `${sujet}. Facture : ${p.lienFacture}. ${MENTION_TVA}` };
}

/**
 * Paiement échoué / impayé, par étapes :
 *  - "echec"  : dès l'échec (relances automatiques Stripe)
 *  - "j7"     : réservation en ligne fermée, page visible avec « Appelez-nous »
 *  - "j30"    : page hors ligne, données gardées 6 mois
 */
export function impaye(p: { salon: Salon; etape: "echec" | "j7" | "j30"; montant: number; lienPaiement: string }): Email {
  const textes = {
    echec: {
      sujet: "Votre paiement n'est pas passé",
      titre: "Paiement refusé.",
      corps: `Le prélèvement de ${esc(fmtPrice(p.montant))} pour ${esc(p.salon.nom)} n'a pas fonctionné (carte expirée ou refusée). Rien ne change pour l'instant : mettez à jour votre carte pour éviter toute coupure.`,
      alerte: "Sans paiement sous 7 jours, la réservation en ligne sera mise en pause. Votre agenda reste accessible.",
    },
    j7: {
      sujet: "Réservation en ligne en pause",
      titre: "Réservations en pause.",
      corps: `Votre abonnement n'est toujours pas réglé : vos clients ne peuvent plus réserver en ligne. Votre page reste visible avec votre numéro, et votre agenda fonctionne normalement.`,
      alerte: "Sans paiement d'ici 23 jours, votre page sera mise hors ligne.",
    },
    j30: {
      sujet: "Votre page est hors ligne",
      titre: "Page hors ligne.",
      corps: `Faute de paiement, la page de ${esc(p.salon.nom)} n'est plus visible. Vos données (agenda, clients, réglages) sont gardées 6 mois : tout revient dès le paiement.`,
      alerte: "Après 6 mois sans paiement, les données seront supprimées.",
    },
  }[p.etape];
  const corps = [
    surtitre(`${p.salon.nom} · abonnement`),
    titreDegressif(textes.titre),
    paragraphe(textes.corps, { gris: true }),
    encadre(textes.alerte),
    doublePilule("À régler", fmtPrice(p.montant), "Mettre à jour ma carte", p.lienPaiement),
  ].join("");
  return { sujet: textes.sujet, html: enveloppe({ apercu: textes.alerte, corps, pied: piedPro }), texte: `${textes.sujet}. ${textes.alerte} Régler : ${p.lienPaiement}` };
}

/** Passage automatique Salon <-> Équipe quand le gérant ajoute ou retire un barbier. */
export function changementOffre(p: { salon: Salon; vers: "Salon" | "Équipe"; nbMembres: number; lienAbonnement: string }): Email {
  const versEquipe = p.vers === "Équipe";
  const sujet = versEquipe ? "Vous passez à l'offre Équipe (29,99 €/mois)" : "Vous repassez à l'offre Salon (19,99 €/mois)";
  const corps = [
    surtitre(`${p.salon.nom} · abonnement`),
    titreDegressif(versEquipe ? "Bienvenue dans l'offre Équipe." : "Retour à l'offre Salon."),
    paragraphe(`Votre équipe compte maintenant ${p.nbMembres} barbier${p.nbMembres > 1 ? "s" : ""}. ${versEquipe
      ? "Votre abonnement passe de 19,99 € à 29,99 € par mois."
      : "Votre abonnement passe de 29,99 € à 19,99 € par mois."} La différence est calculée au prorata sur votre prochaine facture.`, { gris: true }),
    bouton("Voir mon abonnement", p.lienAbonnement, "blanc"),
    paragraphe(MENTION_TVA, { gris: true, taille: 12, marge: 0 }),
  ].join("");
  return { sujet, html: enveloppe({ apercu: "Ajustement au prorata sur la prochaine facture.", corps, pied: piedPro }), texte: `${sujet}. Prorata sur la prochaine facture.` };
}

/** L'équipe du produit a modifié l'espace d'un gérant (mode admin) : on le prévient, avec la liste. */
export function modificationsAdmin(p: { salon: Salon; lignes: string[]; lienEspace: string }): Email {
  const sujet = `Nous avons mis à jour votre espace ${p.salon.nom}`;
  const corps = [
    surtitre(`${p.salon.nom} · votre espace`),
    titreDegressif("Votre espace a été mis à jour."),
    paragraphe(`Comme convenu, l'équipe ${esc(BRAND)} a fait ces changements pour vous :`, { gris: true }),
    encadre(p.lignes.map((l) => `• ${esc(l)}`).join("<br>")),
    bouton("Voir mon espace", p.lienEspace, "blanc"),
  ].join("");
  return { sujet, html: enveloppe({ apercu: `${p.lignes.length} changement${p.lignes.length > 1 ? "s" : ""} dans votre espace.`, corps, pied: piedPro }),
    texte: `${sujet}\n\n${p.lignes.map((l) => `- ${l}`).join("\n")}\n\n${p.lienEspace}` };
}

// ---------------------------------------------------------------------
// Alertes pour l'équipe Go RDV (admins)
// ---------------------------------------------------------------------

export type EvenementAbonnement = "nouveau" | "resiliation_prevue" | "resilie" | "impaye";

/** Prévient les admins quand un salon s'abonne, programme sa résiliation, résilie ou passe en impayé définitif. */
export function alerteAdminAbonnement(p: { salon: string; offre: "Salon" | "Équipe" | null; evt: EvenementAbonnement; fin?: string | null; lienAdmin: string }): Email {
  const offre = p.offre ? `offre ${p.offre}` : "offre inconnue";
  const textes = {
    nouveau: { sujet: `Nouveau salon abonné : ${p.salon}, ${offre}`, titre: "Nouveau salon abonné.", corps: `${esc(p.salon)} vient de payer son abonnement (${esc(offre)}). Sa page est en ligne.` },
    resiliation_prevue: { sujet: `Résiliation programmée : ${p.salon}`, titre: "Résiliation programmée.", corps: `${esc(p.salon)} a demandé l'arrêt de son abonnement (${esc(offre)}).${p.fin ? ` Il reste actif jusqu'au ${esc(fmtDayLong(p.fin))}.` : ""}` },
    resilie: { sujet: `Abonnement terminé : ${p.salon}`, titre: "Abonnement terminé.", corps: `L'abonnement de ${esc(p.salon)} (${esc(offre)}) est terminé.` },
    impaye: { sujet: `Impayé définitif : ${p.salon}`, titre: "Impayé définitif.", corps: `Toutes les relances de paiement de ${esc(p.salon)} ont échoué. L'abonnement est marqué « non payé ».` },
  }[p.evt];
  const corps = [
    surtitre(`${BRAND} · admin`),
    titreDegressif(textes.titre),
    paragraphe(textes.corps, { gris: true }),
    bouton("Voir le salon dans l'admin", p.lienAdmin, "blanc"),
  ].join("");
  return { sujet: textes.sujet, html: enveloppe({ apercu: textes.sujet, corps, pied: piedPro }), texte: `${textes.sujet}. ${p.lienAdmin}` };
}

/** Un gérant a créé son salon mais n'a pas payé : à rappeler. */
export function alerteAdminBrouillon(p: { salon: string; gerant: string; telephone: string; email: string; creeLe: string; lienAdmin: string }): Email {
  const sujet = `Salon créé sans paiement : ${p.salon}`;
  const corps = [
    surtitre(`${BRAND} · admin`),
    titreDegressif("À rappeler."),
    paragraphe(`${esc(p.gerant || "Un gérant")} a créé la page de ${esc(p.salon)} le ${esc(fmtDayLong(p.creeLe))} à ${esc(fmtHour(p.creeLe))}, mais n'a pas encore payé.`, { gris: true }),
    encadre([p.telephone ? `Téléphone : <a href="tel:${esc(p.telephone.replace(/\s/g, ""))}">${esc(p.telephone)}</a>` : "", p.email ? `E-mail : ${esc(p.email)}` : ""].filter(Boolean).join("<br>") || "Aucune coordonnée."),
    bouton("Voir les salons à relancer", p.lienAdmin, "blanc"),
  ].join("");
  return { sujet, html: enveloppe({ apercu: `${p.gerant} · ${p.telephone}`, corps, pied: piedPro }),
    texte: `${sujet}. ${p.gerant} · ${p.telephone} · ${p.email}. ${p.lienAdmin}` };
}

/** Demande reçue par le formulaire « Une question ? » de l'accueil (à rappeler sous 24 h). */
export function questionSite(p: { prenom: string; telephone: string; email: string; question: string }): Email {
  const sujet = `Question de ${p.prenom} sur go-rdv.app`;
  const corps = [
    surtitre(`${BRAND} · formulaire de l’accueil`),
    titreDegressif("Une question."),
    paragraphe(p.question ? esc(p.question).replace(/\n/g, "<br>") : "Pas de question écrite : la personne demande juste à être rappelée."),
    encadre([
      `Prénom : ${esc(p.prenom)}`,
      `Téléphone : <a href="tel:${esc(p.telephone.replace(/[^+\d]/g, ""))}">${esc(p.telephone)}</a>`,
      `E-mail : ${esc(p.email)}`,
    ].join("<br>")),
    paragraphe("Le site promet une réponse dans les 24 h. Répondre à cet e-mail écrit directement à la personne.", { gris: true, taille: 13, marge: 0 }),
  ].join("");
  return { sujet, html: enveloppe({ apercu: `${p.prenom} · ${p.telephone}`, corps, pied: piedPro }),
    texte: `${sujet}\n\n${p.question || "(pas de question écrite)"}\n\n${p.prenom} · ${p.telephone} · ${p.email}` };
}
