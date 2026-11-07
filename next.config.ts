import type { NextConfig } from "next";

const securityHeaders = [
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Les captures de reçu (réduites dans le navigateur) passent par une action serveur.
  experimental: { serverActions: { bodySizeLimit: "2mb" } },
  // Anciennes pages de la v1, retirées : on renvoie vers le nouveau parcours.
  async redirects() {
    return [
      { source: "/:lang(fr|ar|en)/ma-liste", destination: "/:lang/moi", permanent: false },
      { source: "/:lang(fr|ar|en)/liste/:code", destination: "/:lang", permanent: false },
    ];
  },
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
};

export default nextConfig;
