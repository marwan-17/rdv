"use client";
import { useState, type ButtonHTMLAttributes, type PointerEvent, type ReactNode } from "react";

import { t } from "@/lib/i18n";

type Variante = "principal" | "secondaire" | "blanc" | "lien" | "rose";

/** Bouton pilule. Au toucher, une onde rose part du doigt puis s'efface (1,8 s). */
export function Bouton({
  variante = "principal", bloc = false, children, className = "", onPointerDown, ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante; bloc?: boolean; children: ReactNode }) {
  const [ondes, setOndes] = useState<{ id: number; x: number; y: number }[]>([]);
  function toucher(e: PointerEvent<HTMLButtonElement>) {
    onPointerDown?.(e);
    if (variante === "lien") return;
    const r = e.currentTarget.getBoundingClientRect();
    const id = Date.now() + Math.random();
    setOndes((o) => [...o, { id, x: e.clientX - r.left, y: e.clientY - r.top }]);
    setTimeout(() => setOndes((o) => o.filter((w) => w.id !== id)), 1800);
  }
  const cls = ["btn", variante !== "principal" ? variante : "", bloc ? "bloc" : "", className].filter(Boolean).join(" ");
  return (
    <button className={cls} onPointerDown={toucher} {...rest}>
      <span className="contenu">{children}</span>
      {ondes.map((o) => <span key={o.id} className="onde" style={{ left: o.x, top: o.y }} aria-hidden="true" />)}
    </button>
  );
}

/** Bouton retour rond, à placer juste au-dessus du titre. */
export function Retour({ onClick, href, label }: { onClick?: () => void; href?: string; label?: string }) {
  const icone = (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
  if (href) return <a className="retour" href={href} aria-label={label ?? t("Retour")}>{icone}</a>;
  return <button type="button" className="retour" onClick={onClick} aria-label={label ?? t("Retour")}>{icone}</button>;
}
