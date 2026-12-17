"use client";
import { useId, useRef, type InputHTMLAttributes, type ReactNode } from "react";

export function Champ({ label, aide, erreur, ...rest }: InputHTMLAttributes<HTMLInputElement> & { label: string; aide?: ReactNode; erreur?: string }) {
  const id = useId();
  return (
    <div className="champ" data-invalide={erreur ? "true" : undefined}>
      <label htmlFor={id}>{label}</label>
      <input id={id} aria-invalid={erreur ? true : undefined} aria-describedby={erreur || aide ? `${id}-aide` : undefined} {...rest} />
      {erreur ? <span id={`${id}-aide`} className="erreur">{erreur}</span> : aide ? <span id={`${id}-aide`} className="aide">{aide}</span> : null}
    </div>
  );
}

/**
 * Code à 6 chiffres en 6 cases. `surComplet` est appelé dès le 6e chiffre
 * (pas de bouton Valider). Le collage d'un code entier fonctionne.
 */
export function SaisieCode({ valeur, onChange, surComplet, desactive, longueur = 6 }: {
  valeur: string; onChange: (v: string) => void; surComplet?: (v: string) => void; desactive?: boolean; longueur?: number;
}) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);
  function poser(v: string) {
    const propre = v.replace(/\D/g, "").slice(0, longueur);
    onChange(propre);
    refs.current[Math.min(propre.length, longueur - 1)]?.focus();
    if (propre.length === longueur) surComplet?.(propre);
  }
  return (
    <div className="code" role="group" aria-label={`Code à ${longueur} chiffres`}>
      {Array.from({ length: longueur }, (_, i) => (
        <input
          key={i}
          ref={(el) => { refs.current[i] = el; }}
          className={valeur[i] ? "rempli" : ""}
          inputMode="numeric"
          autoComplete={i === 0 ? "one-time-code" : "off"}
          aria-label={`Chiffre ${i + 1}`}
          maxLength={i === 0 ? longueur : 1}
          value={valeur[i] ?? ""}
          disabled={desactive}
          autoFocus={i === 0}
          onChange={(e) => {
            const v = e.target.value;
            if (v.length > 1) return poser(v); // collage ou remplissage automatique
            const chiffre = v.replace(/\D/g, "");
            poser(valeur.slice(0, i) + chiffre + valeur.slice(i + 1));
          }}
          onKeyDown={(e) => {
            if (e.key === "Backspace" && !valeur[i] && i > 0) {
              e.preventDefault();
              onChange(valeur.slice(0, i - 1));
              refs.current[i - 1]?.focus();
            }
          }}
          onPaste={(e) => { e.preventDefault(); poser(e.clipboardData.getData("text")); }}
        />
      ))}
    </div>
  );
}

export function Interrupteur({ label, detail, checked, onChange }: { label: string; detail?: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <label className="interrupteur">
      <span>
        <span className="texte" style={{ fontWeight: 500 }}>{label}</span>
        {detail ? <span className="legende" style={{ display: "block" }}>{detail}</span> : null}
      </span>
      <input type="checkbox" role="switch" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span className="piste" aria-hidden="true" />
    </label>
  );
}
