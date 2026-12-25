import { NextResponse } from "next/server";
import { supabaseServer } from "@/lib/supabase/server";

type Rdv = { id: string; status: string; starts_at: string; ends_at: string; service: string; member: string; salon: { name: string; address: string; city: string; phone: string } };

const ics = (d: string) => new Date(d).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\n/g, "\\n");

// Fichier agenda (.ics) du rendez-vous, pour « Ajouter à mon agenda ».
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const supabase = await supabaseServer();
  const { data } = await supabase.rpc("rdv_client", { p_token: token });
  const r = data as Rdv | null;
  if (!r || r.status === "cancelled") return new NextResponse("Rendez-vous introuvable", { status: 404 });
  const corps = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//prise-de-rdv//FR", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${r.id}@prise-de-rdv`,
    `DTSTAMP:${ics(new Date().toISOString())}`,
    `DTSTART:${ics(r.starts_at)}`,
    `DTEND:${ics(r.ends_at)}`,
    `SUMMARY:${esc(`${r.service} · ${r.salon.name}`)}`,
    `LOCATION:${esc([r.salon.address, r.salon.city].filter(Boolean).join(", "))}`,
    `DESCRIPTION:${esc(`Avec ${r.member}. Tél. du salon : ${r.salon.phone}`)}`,
    "BEGIN:VALARM", "TRIGGER:-PT2H", "ACTION:DISPLAY", `DESCRIPTION:${esc(r.salon.name)}`, "END:VALARM",
    "END:VEVENT", "END:VCALENDAR", "",
  ].join("\r\n");
  return new NextResponse(corps, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": `attachment; filename="rendez-vous.ics"`, "Cache-Control": "no-store" },
  });
}
