import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cache } from "react";
import { supabaseServer } from "@/lib/supabase/server";
import { metier } from "@/lib/metiers";
import { Reservation, type SalonData } from "./Reservation";

export const dynamic = "force-dynamic";

const charger = cache(async (slug: string): Promise<SalonData | null> => {
  if (!/^[a-z0-9-]{3,60}$/.test(slug)) return null;
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("salon_public", { p_slug: slug });
  return (data as SalonData | null) ?? null;
});

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const salon = await charger((await params).slug);
  if (!salon) return { title: "Page introuvable", robots: { index: false } };
  const titre = `${salon.name} · ${metier(salon.trade).label}${salon.city ? ` à ${salon.city}` : ""}`;
  const description = `Prenez rendez-vous en ligne chez ${salon.name}${salon.city ? ` (${salon.city})` : ""} : ${salon.services.slice(0, 3).map((s) => s.title).join(", ")}.`;
  return { title: titre, description, openGraph: { title: titre, description, images: salon.photos.slice(0, 1) } };
}

// Page publique du salon : réservation en ligne sans compte.
export default async function PageSalonPublique({ params }: { params: Promise<{ slug: string }> }) {
  const salon = await charger((await params).slug);
  if (!salon) notFound();
  const jsonLd = {
    "@context": "https://schema.org", "@type": "LocalBusiness", name: salon.name,
    address: { "@type": "PostalAddress", streetAddress: salon.address, postalCode: salon.postal_code, addressLocality: salon.city, addressCountry: "FR" },
    telephone: salon.phone || undefined, image: salon.photos[0],
  };
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />
      <Reservation salon={salon} />
    </>
  );
}
