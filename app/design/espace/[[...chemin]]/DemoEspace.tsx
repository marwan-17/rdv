"use client";
import { useState } from "react";
import { EspaceApp } from "@/components/espace/EspaceApp";
import { contexteDemo } from "@/lib/espace/demo";

export function DemoEspace({ chemin, barbier }: { chemin: string[]; barbier: boolean }) {
  const [ctx] = useState(() => contexteDemo(barbier ? "barbier" : "gerant"));
  return <EspaceApp initial={ctx} demo base="/design/espace" suffixe={barbier ? "?qui=barbier" : ""} chemin={chemin} />;
}
