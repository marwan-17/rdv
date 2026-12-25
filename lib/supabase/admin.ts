import { createClient } from "@supabase/supabase-js";

/**
 * Accès serveur sans droits utilisateur (webhook Stripe, tâches planifiées).
 * Variable Vercel à coller par marwan : SUPABASE_SECRET_KEY (clé « secret » de Supabase).
 * Jamais côté navigateur.
 */
export function supabaseAdmin() {
  const cle = process.env.SUPABASE_SECRET_KEY;
  if (!cle) throw new Error("SUPABASE_SECRET_KEY manquante");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, cle, { auth: { persistSession: false, autoRefreshToken: false } });
}
