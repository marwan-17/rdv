"use client";
import { useEffect } from "react";
import { suivreLiensAppli } from "@/lib/liens-appli";

/** Liens universels go-rdv.app dans l'appli iPhone (lib/liens-appli.ts). */
export function LiensAppli() {
  useEffect(suivreLiensAppli, []);
  return null;
}
