"use client";

import { useEffect } from "react";
import { brancherSite } from "@/lib/site/navigateur";

/** Branche menu, démo et animations sur les pages du site servies avec React (voir lib/site/navigateur.ts). */
export function Interactions() {
  useEffect(brancherSite, []);
  return null;
}
