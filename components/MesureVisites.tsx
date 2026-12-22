"use client";
import { useEffect } from "react";
import { Analytics, type BeforeSendEvent } from "@vercel/analytics/next";
import { appareilInterne, marquerAppareilInterne } from "@/lib/visites-internes";

const filtrer = (e: BeforeSendEvent) => (appareilInterne() ? null : e);

/** Mesure d'audience Vercel, sans les appareils de l'équipe. */
export function MesureVisites() { return <Analytics beforeSend={filtrer} />; }

/** À poser uniquement sur les pages réservées aux admins : cet appareil n'est plus compté. */
export function AppareilInterne() {
  useEffect(marquerAppareilInterne, []);
  return null;
}
