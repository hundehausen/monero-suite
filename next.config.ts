import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV === "development";

const nextConfig: NextConfig = {
  devIndicators: false,
  // next dev only serves HTTP. Browsers on another machine use the LAN IP as
  // origin; without this, /_next chunks and HMR return 403.
  ...(isDev
    ? {
        allowedDevOrigins: ["192.168.*.*", "10.*.*.*", "172.*.*.*"],
      }
    : {}),
  // Type-checks every internal href and router call against the real routes.
  typedRoutes: true,
  experimental: {
    // react-icons and date-fns are optimized by default; Mantine is not.
    optimizePackageImports: ["@mantine/core", "@mantine/hooks"],
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Frame-Options", value: "DENY" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "X-DNS-Prefetch-Control", value: "on" },
          // HSTS and upgrade-insecure-requests assume HTTPS. next dev is HTTP,
          // including over LAN (http://192.168.x.x:3000), so they pin the
          // browser onto a TLS port that is not serving TLS.
          ...(!isDev
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
              ]
            : []),
          {
            key: "Content-Security-Policy",
            value: [
              "default-src 'self'",
              `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
              "style-src 'self' 'unsafe-inline'",
              "img-src 'self' data:",
              "font-src 'self'",
              "connect-src 'self' https://*.vercel-storage.com",
              "object-src 'none'",
              "frame-ancestors 'none'",
              "form-action 'self'",
              "base-uri 'self'",
              ...(!isDev ? ["upgrade-insecure-requests"] : []),
            ].join("; "),
          },
        ],
      },
    ];
  },
};

export default nextConfig;
