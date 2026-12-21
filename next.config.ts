import type { NextConfig } from "next";

const nextConfig: NextConfig = {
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
