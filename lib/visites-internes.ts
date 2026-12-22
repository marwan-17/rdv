// Appareils de l'équipe Go RDV : marqués quand un admin ouvre /admin, puis plus jamais comptés dans les visites.
export const CLE_APPAREIL_INTERNE = "gordv-appareil-interne";

export function appareilInterne(): boolean {
  try { return window.localStorage.getItem(CLE_APPAREIL_INTERNE) === "1"; } catch { return false; }
}

export function marquerAppareilInterne() {
  try { window.localStorage.setItem(CLE_APPAREIL_INTERNE, "1"); } catch { /* stockage bloqué : l'appareil reste compté */ }
}
