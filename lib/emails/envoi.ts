import nodemailer from "nodemailer";
import type { Email } from "./layout";

/*
 * Envoi par le SMTP Brevo. Variables Vercel (collées par marwan, jamais dans le code) :
 * SMTP_USER (identifiant SMTP Brevo), SMTP_PASS (clé SMTP), SMTP_FROM (« Nom <adresse vérifiée chez Brevo> »),
 * et si besoin SMTP_HOST, SMTP_PORT.
 * Sans ces variables, rien ne part (renvoie false) : l'appli propose alors un lien à copier.
 */
export function emailsActifs(): boolean {
  return Boolean(process.env.SMTP_PASS && process.env.SMTP_USER && process.env.SMTP_FROM);
}

let transport: ReturnType<typeof nodemailer.createTransport> | null = null;

export async function envoyerEmail(a: string, e: Email, opts: { repondreA?: string } = {}): Promise<boolean> {
  if (!emailsActifs()) return false;
  transport ??= nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp-relay.brevo.com",
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: false,
    auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS },
  });
  try {
    await transport.sendMail({
      from: process.env.SMTP_FROM,
      to: a, subject: e.sujet, html: e.html, text: e.texte, replyTo: opts.repondreA,
    });
    return true;
  } catch (err) {
    console.error("envoi e-mail", err);
    return false;
  }
}
