// Statistiques de visite lues chez Vercel Web Analytics (API REST, côté serveur uniquement).
// Jeton : VERCEL_ANALYTICS_TOKEN (créé par marwan dans Vercel, jamais exposé au navigateur).

const API = "https://api.vercel.com/v1/query/web-analytics/visits";
const PROJET = process.env.VERCEL_PROJECT_ID || "prj_QZnnfPeX0gsagMqP9zuRvocP8kR6";
const EQUIPE = process.env.VERCEL_ANALYTICS_TEAM_ID || "team_k2z7raEXuXq8DMSBH9kbHF47";

export type Ligne = { cle: string; visiteurs: number; vues: number };
export type Statistiques = {
  visiteurs: number; vues: number;
  parJour: Ligne[]; pages: Ligne[]; sources: Ligne[]; appareils: Ligne[]; pays: Ligne[];
};

export type Vue = "prospects" | "tout";

// Prospects = visites depuis la France (outre-mer compris), sur le site public et l'inscription.
const PAYS = ["FR", "GP", "MQ", "GF", "RE", "YT"];
const PAGES_INTERNES = ["/espace", "/admin", "/connexion", "/design", "/demo", "/auth", "/code", "/rejoindre", "/rdv"];

/** Filtre OData de Vercel pour la vue « prospects » : sans écrans internes, ni pages des salons, ni étranger. */
export function filtreProspects(): string {
  const internes = PAGES_INTERNES.map((p) => `startswith(requestPath,'${p}')`);
  return `country in (${PAYS.map((p) => `'${p}'`).join(",")}) and not (${[...internes, "startswith(route,'/[slug]')"].join(" or ")})`;
}

export function jetonPresent(): boolean { return !!process.env.VERCEL_ANALYTICS_TOKEN; }

async function appel(chemin: "count" | "aggregate", params: Record<string, string>): Promise<{ data: unknown }> {
  const q = new URLSearchParams({ projectId: PROJET, teamId: EQUIPE, ...params });
  const r = await fetch(`${API}/${chemin}?${q}`, {
    headers: { Authorization: `Bearer ${process.env.VERCEL_ANALYTICS_TOKEN}` },
    next: { revalidate: 300 },
  });
  if (!r.ok) {
    const corps = (await r.text().catch(() => "")).slice(0, 300);
    console.error("Vercel Analytics", chemin, r.status, corps);
    throw new Error(`Vercel ${r.status} : ${corps}`);
  }
  return r.json();
}

const nombre = (v: unknown) => (typeof v === "number" ? v : Number(v) || 0);

/** Transforme les lignes renvoyées par l'API (forme souple) en { cle, visiteurs, vues }. */
export function lignes(data: unknown, dimension: string): Ligne[] {
  if (!Array.isArray(data)) return [];
  return data.map((x: Record<string, unknown>) => ({
    cle: String(x[dimension] ?? x.key ?? x.timestamp ?? "") || "(direct)",
    visiteurs: nombre(x.visitors ?? x.devices),
    vues: nombre(x.pageviews ?? x.total ?? x.count),
  }));
}

export async function statistiques(jours: number, vue: Vue = "prospects"): Promise<Statistiques> {
  // Vercel arrondit au jour : jusqu'à demain 0 h UTC pour inclure aujourd'hui.
  const until = new Date(); until.setUTCHours(24, 0, 0, 0);
  const since = new Date(until.getTime() - jours * 86400_000);
  const periode: Record<string, string> = { since: since.toISOString(), until: until.toISOString() };
  if (vue === "prospects") periode.filter = filtreProspects();
  const agr = (by: string, limit = 10) => appel("aggregate", { ...periode, by, limit: String(limit) })
    .then((r) => lignes(r.data, by));
  const [total, parJour, pages, sources, appareils, pays] = await Promise.all([
    appel("count", periode), agr("day", 100), agr("requestPath", 15), agr("referrerHostname"), agr("deviceType"), agr("country"),
  ]);
  const t = (total.data ?? {}) as Record<string, unknown>;
  return { visiteurs: nombre(t.visitors), vues: nombre(t.pageviews), parJour, pages, sources, appareils, pays };
}
