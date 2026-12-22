import { DEMO_PANNEAUX } from "@/components/site/illustrationsDemo";

/** Panneaux cachés de la démo de la page d'accueil (components/site/DemoEspace.tsx), chargés à la demande. */
export const dynamic = "force-static";

export function GET() {
  return Response.json(DEMO_PANNEAUX);
}
