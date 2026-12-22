import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // The iPhone widgets are drawn on the server: its renderer is a native package, and its fonts and pictures are read from disk.
  serverExternalPackages: ["@resvg/resvg-js"],
  outputFileTracingIncludes: { "/api/widgets/*": ["src/server/phone-assets/**/*"] },
  // Rendered objects never change in place: a new render goes in a new version folder.
  headers: async () => [{ source: "/3d/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] }],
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
