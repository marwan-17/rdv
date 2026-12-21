import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async redirects() {
    // Les guides sont devenus les articles du blog (21/12/2026).
    return [
      { source: "/guides", destination: "/blog", permanent: true },
      { source: "/guides/:article", destination: "/blog/:article", permanent: true },
    ];
  },
};

export default nextConfig;
