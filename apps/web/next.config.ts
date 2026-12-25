import path from "node:path";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    unoptimized: true,
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.supabase.co",
      },
    ],
  },
  // The Expo web app is exported into public/app by scripts/build-with-app.mjs.
  // Real files there are served as-is; any other /app/... path is one of the
  // app's own screens, so hand it the app's index.html.
  async rewrites() {
    return {
      beforeFiles: [],
      // Installed Android apps ask here for updates (publish-app-update.mjs).
      afterFiles: [
        {
          source: "/app-update",
          has: [
            { type: "header", key: "expo-runtime-version", value: "(?<fingerprint>[a-f0-9]{16})" },
          ],
          destination: "/updates/:fingerprint.json",
        },
      ],
      fallback: [{ source: "/app/:path*", destination: "/app/index.html" }],
    };
  },
  async headers() {
    return [
      {
        source: "/app-update",
        headers: [
          { key: "expo-protocol-version", value: "1" },
          { key: "expo-sfv-version", value: "0" },
          { key: "cache-control", value: "private, max-age=0" },
        ],
      },
    ];
  },
  turbopack: {
    root: path.resolve(__dirname, "../.."),
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
