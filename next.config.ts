import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  // next build also puts what the server needs into .next/standalone: a
  // small server.js and only the packages it really uses. Our Dockerfile
  // runs that folder.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // The "N" button in development sits bottom left by default, on top of
  // our Sign out button.
  devIndicators: { position: "bottom-right" },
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
