"use client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { supabaseBrowser } from "@/lib/supabase/client";

/** Exonérer un salon (pilote, partenaire) ou annuler l'exonération. */
export function BoutonOffrir({ id, offert }: { id: string; offert: boolean }) {
  const router = useRouter();
  const [occupe, setOccupe] = useState(false);
  return (
    <button className="mini sans-bord" disabled={occupe} onClick={async () => {
      if (!confirm(offert ? "Retirer l'abonnement offert ?" : "Offrir l'abonnement à ce salon ?")) return;
      setOccupe(true);
      await supabaseBrowser().rpc("admin_offrir", { b: id, offert: !offert });
      router.refresh();
      setOccupe(false);
    }}>{offert ? "Retirer l'offert" : "Offrir"}</button>
  );
}
