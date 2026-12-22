/*
 * Après « next build » : allège les pages du site vitrine, qui n'ont pas besoin de React.
 * Dans chaque page HTML générée :
 * - les scripts de Next (React, données d'hydratation) sont remplacés par un petit script (lib/site/entree.ts) ;
 * - les feuilles de style sont écrites dans la page : plus rien ne retarde l'affichage.
 * Le blog et le plan du site (régénérés toutes les heures par Next) ne sont pas touchés et gardent React.
 * Une page inattendue est laissée telle quelle : elle marche aussi avec React.
 */
import { readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { build } from "esbuild";

const racine = process.cwd();
const dist = path.join(racine, ".next");
const app = path.join(dist, "server/app");

const manifeste = JSON.parse(await readFile(path.join(dist, "prerender-manifest.json"), "utf8"));

const { outputFiles } = await build({
  entryPoints: [path.join(racine, "lib/site/entree.ts")],
  bundle: true, minify: true, write: false, format: "iife", target: ["es2022", "safari16"], charset: "utf8",
  tsconfig: path.join(racine, "tsconfig.json"),
  define: {
    "process.env.NODE_ENV": '"production"',
    CONFIG_MESURE: JSON.stringify(process.env.NEXT_PUBLIC_VERCEL_OBSERVABILITY_CLIENT_CONFIG ?? ""),
  },
});
const script = `<script>${outputFiles[0].text.trim().replace(/<\/script/gi, "<\\/script")}</script>`;

const styles = new Map();
async function style(href) {
  const chemin = href.split("?")[0];
  if (!styles.has(chemin)) {
    const css = await readFile(path.join(dist, chemin.replace(/^\/_next\//, "")), "utf8");
    const dossier = path.posix.dirname(chemin);
    styles.set(chemin, css
      .replace(/url\((["']?)(?!["']?(?:data:|https?:|\/|#))([^)"']+)\1\)/g, (_, g, u) => `url(${g}${path.posix.join(dossier, u)}${g})`)
      .replace(/\/\*# sourceMappingURL=.*?\*\//g, "")
      .replace(/<\/style/gi, "<\\/style"));
  }
  return styles.get(chemin);
}

async function alleger(html) {
  if (!html.includes('class="s-page"') || /<template id="[BPS]:/.test(html)) return null;
  const liens = [...html.matchAll(/<link rel="stylesheet" href="(\/_next\/[^"]+)"[^>]*>/g)];
  if (!liens.length) return null;
  const css = (await Promise.all(liens.map((l) => style(l[1])))).join("\n");
  let premier = true;
  let sortie = html
    .replace(/<link rel="stylesheet" href="\/_next\/[^"]+"[^>]*>/g, () => { if (!premier) return ""; premier = false; return "@@STYLES@@"; })
    .replace(/<link rel="preload" as="script"[^>]*>/g, "")
    .replace(/<link rel="manifest"[^>]*>/g, "") // sert à installer l'appli depuis l'espace, pas depuis le site : une requête de moins
    .replace(/<script\b([^>]*)>([\s\S]*?)<\/script>/g, (tout, attributs, code) =>
      /\ssrc="\/_next\//.test(attributs) || /__next_f|\$R[A-Z]/.test(code) ? "" : tout);
  if (/__next_f|src="\/_next\/static\/[^"]+\.js/.test(sortie) || !sortie.includes("</body>")) return null;
  sortie = sortie.replace("@@STYLES@@", () => `<style>${css}</style>`).replace("</body>", () => `${script}</body>`);
  return sortie;
}

/**
 * Fichiers HTML générés, par adresse de page. En local : .next/server/app/tarifs.html.
 * Sur Vercel : .next/output (static/tarifs.html ou functions/tarifs.prerender-fallback.html).
 */
async function pagesHtml() {
  const pages = new Map();
  for (const dossier of ["server/app", "output/static", "output/functions"]) {
    const base = path.join(dist, dossier);
    const noms = await readdir(base, { recursive: true }).catch(() => []);
    for (const nom of noms) {
      const m = nom.match(/^(.*?)(?:\.prerender-fallback)?\.html$/);
      if (!m || nom.includes(".func/")) continue;
      const route = m[1] === "index" ? "/" : `/${m[1]}`;
      pages.set(route, [...(pages.get(route) ?? []), path.join(base, nom)]);
    }
  }
  return pages;
}

const pages = await pagesHtml();
let faites = 0;
const ignorees = [];
for (const [route, info] of Object.entries(manifeste.routes)) {
  if (info.initialRevalidateSeconds !== false) continue;
  for (const fichier of pages.get(route) ?? []) {
    const legere = await alleger(await readFile(fichier, "utf8"));
    if (!legere) { ignorees.push(route); continue; }
    await writeFile(fichier, legere);
    faites++;
  }
}
console.log(`Site allégé : ${faites} pages, script ${(script.length / 1024).toFixed(1)} Ko.${ignorees.length ? ` Laissées telles quelles : ${ignorees.join(", ")}` : ""}`);
if (!faites) {
  // Le site marche aussi sans cette étape : on prévient, sans bloquer une mise en ligne.
  console.warn("ATTENTION : aucune page du site allégée, vérifier scripts/alleger-site.mjs. Fichiers vus :", (await readdir(path.join(dist, "output"), { recursive: true }).catch(() => [])).filter((n) => /tarifs/.test(n)).join(" "));
}
