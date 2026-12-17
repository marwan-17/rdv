import { NextResponse, type NextRequest } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

// Recherche de la fiche Google du salon (Places API New), pour pré-remplir l'inscription.
// Réservé aux comptes connectés. Sans clé GOOGLE_MAPS_API_KEY : { disponible: false }, saisie à la main.
//   GET ?q=Maison Fade Lyon  → { resultats: [{ id, nom, adresse }] }
//   GET ?id=<place id>       → { fiche: { id, nom, adresse, code_postal, ville, telephone, periods } }

const API = "https://places.googleapis.com/v1";

export async function GET(req: NextRequest) {
  const cle = process.env.GOOGLE_MAPS_API_KEY;
  if (!cle) return NextResponse.json({ disponible: false });

  const supabase = await supabaseServer();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ erreur: "non connecté" }, { status: 401 });

  if (req.nextUrl.searchParams.has("verifier")) return NextResponse.json({ disponible: true });
  const q = req.nextUrl.searchParams.get("q")?.trim().slice(0, 120);
  const id = req.nextUrl.searchParams.get("id")?.trim();

  try {
    if (q) {
      const r = await fetch(`${API}/places:searchText`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Goog-Api-Key": cle,
          "X-Goog-FieldMask": "places.id,places.displayName,places.formattedAddress",
        },
        body: JSON.stringify({ textQuery: q, languageCode: "fr", regionCode: "FR", pageSize: 5 }),
        cache: "no-store",
      });
      const d = await r.json();
      const resultats = (d.places ?? []).map((p: { id: string; displayName?: { text: string }; formattedAddress?: string }) => ({
        id: p.id, nom: p.displayName?.text ?? "", adresse: p.formattedAddress ?? "",
      }));
      return NextResponse.json({ disponible: true, resultats });
    }
    if (id && /^[A-Za-z0-9_-]{10,300}$/.test(id)) {
      const r = await fetch(`${API}/places/${id}?languageCode=fr&regionCode=FR`, {
        headers: {
          "X-Goog-Api-Key": cle,
          "X-Goog-FieldMask": "id,displayName,addressComponents,nationalPhoneNumber,regularOpeningHours.periods",
        },
        cache: "no-store",
      });
      const p = await r.json();
      type Comp = { longText: string; types: string[] };
      const comp = (t: string) => (p.addressComponents as Comp[] | undefined)?.find((c) => c.types.includes(t))?.longText ?? "";
      const rue = [comp("street_number"), comp("route")].filter(Boolean).join(" ");
      return NextResponse.json({
        disponible: true,
        fiche: {
          id: p.id,
          nom: p.displayName?.text ?? "",
          adresse: rue,
          code_postal: comp("postal_code"),
          ville: comp("locality"),
          telephone: p.nationalPhoneNumber ?? "",
          periods: p.regularOpeningHours?.periods ?? [],
        },
      });
    }
    return NextResponse.json({ erreur: "requête vide" }, { status: 400 });
  } catch {
    return NextResponse.json({ disponible: true, erreur: "Google ne répond pas" }, { status: 502 });
  }
}
