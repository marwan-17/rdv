// Remplace le module de compatibilité de Next (next.config.ts) : les navigateurs que Next prend en charge
// (Chrome 111, Safari 16.4, Firefox 111 et plus récents) ont déjà tout, sauf URL.canParse.
if (!("canParse" in URL)) {
  URL.canParse = (adresse, base) => {
    try { return !!new URL(adresse, base); } catch { return false; }
  };
}
