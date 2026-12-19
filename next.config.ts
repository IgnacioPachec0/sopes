import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    // Sin señal, las navegaciones y las Server Actions esperan y se reintentan
    // solas al volver la red, en vez de fallar (ver components/sin-senal.tsx).
    useOffline: true,
  },
  async headers() {
    return [
      {
        // El service worker nunca se cachea: así cada versión nueva llega.
        source: "/sw.js",
        headers: [
          {
            key: "Content-Type",
            value: "application/javascript; charset=utf-8",
          },
          {
            key: "Cache-Control",
            value: "no-cache, no-store, must-revalidate",
          },
          {
            key: "Content-Security-Policy",
            value: "default-src 'self'; script-src 'self'",
          },
        ],
      },
    ];
  },
  images: {
    // Logos de los activos (components/inversiones/logo-activo.tsx).
    remotePatterns: [
      new URL("https://financialmodelingprep.com/image-stock/**"),
    ],
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
