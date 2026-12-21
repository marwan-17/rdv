/*
 * Gabarit commun des e-mails, d'après la DA v7.
 * Contraintes des messageries (Gmail, Outlook, Orange, iCloud) : tableaux,
 * styles en ligne, pas de CSS externe. Funnel Display/Sans sont demandées
 * mais la plupart des messageries retombent sur la police système : la mise
 * en page tient sans elles.
 */
import { siteUrl } from "@/lib/config";


export const C = {
  noir: "#0F0F10",
  graphite: "#2A2A2D",
  gris: "#5F6064",
  grisClair: "#B9BAC0",
  perle: "#D6D6DA",
  brume: "#EBEBED",
  blancCasse: "#FAFAF9",
  blanc: "#FFFFFF",
};

const TITRE = "'Funnel Display', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const TEXTE = "'Funnel Sans', -apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";

export type Email = { sujet: string; html: string; texte: string };

/** Échappe le texte venant des utilisateurs (noms, notes…) avant de l'insérer dans le HTML. */
export function esc(s: string | number | null | undefined): string {
  return String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/** Titre à graisse dégressive (800 -> 300), lettre par lettre, comme dans l'appli. */
export function titreDegressif(texte: string, taille = 30): string {
  const lettres = [...texte].filter((c) => c !== " ").length;
  const pas = lettres > 1 ? 500 / (lettres - 1) : 0;
  let i = 0;
  const html = [...texte]
    .map((c) => (c === " " ? " " : `<span style="font-weight:${Math.round(800 - pas * i++)}">${esc(c)}</span>`))
    .join("");
  return `<h1 style="margin:0 0 12px;font-family:${TITRE};font-size:${taille}px;line-height:1.08;letter-spacing:-0.02em;font-weight:600;color:${C.noir}">${html}</h1>`;
}

export function paragraphe(html: string, opts: { gris?: boolean; taille?: number; marge?: number } = {}): string {
  return `<p style="margin:0 0 ${opts.marge ?? 16}px;font-family:${TEXTE};font-size:${opts.taille ?? 15}px;line-height:1.55;color:${opts.gris ? C.gris : C.noir}">${html}</p>`;
}

export function surtitre(texte: string): string {
  return `<p style="margin:0 0 10px;font-family:${TEXTE};font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:${C.gris}">${esc(texte)}</p>`;
}

/** Bouton pilule noir (ou blanc à contour). */
export function bouton(libelle: string, href: string, variante: "noir" | "blanc" = "noir"): string {
  const fond = variante === "noir" ? C.noir : C.blanc;
  const couleur = variante === "noir" ? C.blancCasse : C.noir;
  const bord = variante === "noir" ? C.noir : C.perle;
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 10px"><tr><td align="center" style="border-radius:999px;background:${fond};border:1px solid ${bord}">
<a href="${esc(href)}" style="display:block;padding:15px 22px;font-family:${TEXTE};font-size:15px;font-weight:500;color:${couleur};text-decoration:none;border-radius:999px">${esc(libelle)}</a>
</td></tr></table>`;
}

/** Signature de la DA : capsule noire avec le contexte, et le bouton blanc dedans. */
export function doublePilule(gauche: string, droite: string, libelle: string, href: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:8px 0 16px;background:${C.noir};border-radius:30px"><tr><td style="padding:10px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td style="padding:4px 12px 10px;font-family:${TEXTE};font-size:13px;color:${C.grisClair}">${esc(gauche)}</td>
${droite ? `<td align="right" style="padding:4px 12px 10px;font-family:${TEXTE};font-size:13px;color:${C.blanc};font-weight:500">${esc(droite)}</td>` : ""}
</tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="border-radius:999px;background:${C.blanc}">
<a href="${esc(href)}" style="display:block;padding:15px 22px;font-family:${TEXTE};font-size:15px;font-weight:500;color:${C.noir};text-decoration:none;border-radius:999px">${esc(libelle)}</a>
</td></tr></table>
</td></tr></table>`;
}

/** Carte blanche « récapitulatif » : grande heure + lignes de détail. */
export function recap(heure: string, jour: string, lignes: [string, string][]): string {
  const rows = lignes
    .map(([k, v]) => `<tr><td style="padding:10px 0;border-top:1px solid ${C.brume};font-family:${TEXTE};font-size:13px;color:${C.gris}">${esc(k)}</td>
<td align="right" style="padding:10px 0;border-top:1px solid ${C.brume};font-family:${TEXTE};font-size:14px;color:${C.noir};font-weight:500">${esc(v)}</td></tr>`)
    .join("");
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;background:${C.blanc};border:1px solid ${C.perle};border-radius:20px"><tr><td style="padding:20px 20px 10px">
<p style="margin:0;font-family:${TITRE};font-size:40px;line-height:1;font-weight:700;letter-spacing:-0.02em;color:${C.noir}">${esc(heure)}</p>
<p style="margin:6px 0 14px;font-family:${TEXTE};font-size:15px;color:${C.gris}">${esc(jour)}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">${rows}</table>
</td></tr></table>`;
}

/** Grand code à 6 chiffres. */
export function blocCode(code: string): string {
  // Le code est d'un seul bloc (sélection en un appui long, « Tout sélectionner » sur certains clients mail).
  // Un vrai bouton « Copier » est impossible dans un e-mail (pas de JavaScript) : sur iPhone, le code est aussi
  // proposé tout seul au-dessus du clavier (champ « one-time-code »), et Gmail affiche son propre bouton « Copier ».
  return `<p style="margin:0 0 8px;padding:18px 0;background:${C.blanc};border:1px solid ${C.perle};border-radius:16px;text-align:center;font-family:${TITRE};font-size:36px;font-weight:700;letter-spacing:0.3em;color:${C.noir};-webkit-user-select:all;user-select:all">${esc(code)}</p>
<p style="margin:0 0 20px;text-align:center;font-family:${TEXTE};font-size:12px;color:${C.gris}">Touchez longuement le code pour le copier.</p>`;
}

/** Encadré d'alerte discret (contour noir, pas de couleur vive). */
export function encadre(html: string): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:0 0 20px;border:1px solid ${C.noir};border-radius:16px"><tr><td style="padding:14px 16px;font-family:${TEXTE};font-size:14px;line-height:1.5;color:${C.noir}">${html}</td></tr></table>`;
}

/** Logo « go rdv » en image (les messageries n'affichent pas le SVG). */
function logo(base: string = siteUrl()): string {
  return `<img src="${base}/logo/go-rdv-noir.png" width="84" height="26" alt="go rdv" style="display:block;border:0;width:84px;height:auto;margin:0 0 22px">`;
}

/**
 * Enveloppe complète : fond brume, carte blanc cassé arrondie, pied de page.
 * `apercu` = texte gris affiché par la messagerie à côté de l'objet.
 * `base` = adresse du site pour le logo (par défaut siteUrl()).
 */
export function enveloppe(opts: { apercu: string; corps: string; pied?: string; base?: string }): string {
  return `<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><meta name="supported-color-schemes" content="light">
<link href="https://fonts.googleapis.com/css2?family=Funnel+Display:wght@300..800&family=Funnel+Sans:wght@400;500&display=swap" rel="stylesheet">
<title></title></head>
<body style="margin:0;padding:0;background:${C.brume}">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(opts.apercu)}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${C.brume}"><tr><td align="center" style="padding:32px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;background:${C.blancCasse};border-radius:28px"><tr><td style="padding:32px 28px 24px">
${logo(opts.base)}
${opts.corps}
</td></tr></table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px"><tr><td style="padding:18px 28px 0;font-family:${TEXTE};font-size:12px;line-height:1.5;color:${C.gris};text-align:center">
${opts.pied ?? ""}
</td></tr></table>
</td></tr></table>
</body></html>`;
}
