import type { NextConfig } from "next";

const isProd = process.env.NODE_ENV === "production";

// The browser talks to the API through the same origin (`/api/v1/...`), so there is no CORS preflight.
// In production Nginx routes /api to the backend; this rewrite does the same for `next dev` / `next start`.
// NOTE: rewrites and headers are evaluated at BUILD time (they are baked into the standalone output).
const BACKEND_INTERNAL_URL = (
  process.env.BACKEND_INTERNAL_URL ?? "http://127.0.0.1:4500"
).replace(/\/$/, "");

// Origin the browser uploads files to (presigned PUT to MinIO / S3). Must match backend S3_PUBLIC_ENDPOINT.
const S3_PUBLIC_ORIGIN = process.env.S3_PUBLIC_ORIGIN
  ? new URL(process.env.S3_PUBLIC_ORIGIN).origin
  : "";

const csp = [
  "default-src 'self'",
  // Next injects small inline bootstrap scripts; a per-request nonce would force every page to render
  // dynamically (slower), so inline scripts are allowed but eval, remote scripts and plugins are not.
  `script-src 'self' 'unsafe-inline'${isProd ? "" : " 'unsafe-eval'"}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  // In development MinIO runs on loopback (its port is chosen by the backend), so any loopback port is allowed
  `connect-src 'self' ${S3_PUBLIC_ORIGIN}${isProd ? "" : " http://127.0.0.1:* http://localhost:*"}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isProd ? ["upgrade-insecure-requests"] : []),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "no-referrer" },
  {
    key: "Permissions-Policy",
    value:
      "camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()",
  },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  { key: "Cross-Origin-Resource-Policy", value: "same-origin" },
  ...(isProd
    ? [
        {
          key: "Strict-Transport-Security",
          value: "max-age=63072000; includeSubDomains; preload",
        },
      ]
    : []),
];

const nextConfig: NextConfig = {
  output: "standalone",
  poweredByHeader: false,
  // Hides the floating Next.js development badge/overlay button (bottom-left corner)
  devIndicators: false,
  reactStrictMode: true,
  compress: true,
  images: { remotePatterns: [] },
  experimental: {
    // Keep visited pages in the client router cache so going back to a menu entry is instant
    staleTimes: { dynamic: 30, static: 300 },
    // Import only the icons / helpers that are used instead of whole barrels (faster compile and smaller JS)
    optimizePackageImports: ["lucide-react", "@tanstack/react-query", "date-fns"],
  },
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: `${BACKEND_INTERNAL_URL}/api/:path*`,
      },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Authenticated pages must never be stored by shared caches or the back/forward cache of a shared PC
      {
        source: "/(dashboard|advisor|admin)/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
