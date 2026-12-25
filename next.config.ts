import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Pas d'ancien JavaScript inutile dans le navigateur (lib/polyfill-next.js).
  turbopack: { resolveAlias: { "../build/polyfills/polyfill-module": "./lib/polyfill-next.js" } },
  async redirects() {
    // Les guides sont devenus les articles du blog (21/12/2026).
    return [
      { source: "/guides", destination: "/blog", permanent: true },
      { source: "/guides/:article", destination: "/blog/:article", permanent: true },
    ];
  },
};

export default nextConfig;
