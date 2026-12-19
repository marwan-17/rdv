/** Nombre maximum de photos d'un salon (carrousel de la page). */
export const MAX_PHOTOS = 4;

/** Réduit une photo (1600 px max, JPEG) avant envoi. */
export async function reduirePhoto(f: Blob, cote = 1600, qualite = 0.85): Promise<Blob> {
  const img = await createImageBitmap(f);
  const k = Math.min(1, cote / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * k); c.height = Math.round(img.height * k);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r, x) => c.toBlob((b) => (b ? r(b) : x(new Error("photo"))), "image/jpeg", qualite));
}

/** Même chose, en data URL (pour garder la photo dans le brouillon avant la création du salon). */
export async function photoEnDataUrl(f: Blob): Promise<string> {
  const b = await reduirePhoto(f, 1400, 0.8);
  return new Promise((r, x) => { const l = new FileReader(); l.onload = () => r(String(l.result)); l.onerror = () => x(l.error); l.readAsDataURL(b); });
}
