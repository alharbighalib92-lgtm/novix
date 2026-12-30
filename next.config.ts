import type { NextConfig } from "next";

/** What the site's pages may load and who may show them in a frame. Pages are prebuilt, so inline scripts can't carry a one-time code. */
const CSP = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' 'wasm-unsafe-eval'${process.env.NODE_ENV === "development" ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "media-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' data: blob:",
  "worker-src 'self' blob:",
  // Live previews of client sites, TikTok and YouTube.
  "frame-src 'self' https:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'self'",
].join("; ");

const nextConfig: NextConfig = {
  // The iPhone widgets and the certificates are drawn on the server: the renderer is a native package, and its fonts and pictures are read from disk.
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: { "/api/widgets/*": ["src/server/phone-assets/**/*"], "/api/certificate/*": ["src/server/certificate-assets/**/*"] },
  // Rendered objects never change in place: a new render goes in a new version folder.
  headers: async () => [
    { source: "/3d/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    {
      // Files and videos under /api set their own.
      source: "/((?!api/).*)",
      headers: [
        { key: "Content-Security-Policy", value: CSP },
        { key: "X-Frame-Options", value: "SAMEORIGIN" },
        { key: "X-Content-Type-Options", value: "nosniff" },
        { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      ],
    },
  ],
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
