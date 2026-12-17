import type { ReactNode } from "react";
import { Icone, type NomIcone } from "./Icone";

export type Onglet = { href: string; label: string; icone: NomIcone };

/** Barre d'onglets du téléphone : noire, onglet actif en pilule blanche. */
export function BarreOnglets({ onglets, actif, statique = false }: { onglets: Onglet[]; actif: string; statique?: boolean }) {
  return (
    <nav className={`onglets${statique ? " statique" : ""}`} aria-label="Navigation">
      {onglets.map((o) => (
        <a key={o.href} href={o.href} aria-current={o.href === actif ? "page" : undefined}>
          <Icone nom={o.icone} />
          <span className={o.href === actif ? undefined : "invisible"}>{o.label}</span>
        </a>
      ))}
    </nav>
  );
}

/** Menu latéral de l'ordinateur. */
export function MenuLateral({ onglets, actif, marque, bas }: { onglets: Onglet[]; actif: string; marque: ReactNode; bas?: ReactNode }) {
  return (
    <nav className="menu-lateral" aria-label="Menu">
      <div className="marque">{marque}</div>
      {onglets.map((o) => (
        <a key={o.href} href={o.href} aria-current={o.href === actif ? "page" : undefined}>
          <Icone nom={o.icone} />
          {o.label}
        </a>
      ))}
      {bas}
    </nav>
  );
}
