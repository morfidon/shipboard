import type { NextConfig } from "next";
import { withSentryConfig } from "@sentry/nextjs/config";

const isDev = process.env.NODE_ENV === "development";

// Files go from the browser straight to our file storage, so pages may
// connect there too. next.config.ts runs during the build, so the build
// needs S3_ENDPOINT.
const storage = process.env.S3_ENDPOINT
  ? new URL(process.env.S3_ENDPOINT).origin
  : "";

// Where our pages may load things from, and what they may do. It works
// without a nonce, so every page keeps its static shell. 'unsafe-inline':
// Next.js puts each page's data in small scripts inside the HTML.
// 'unsafe-eval': React uses eval in development, for better error messages.
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' blob: data:",
  "font-src 'self'",
  `connect-src 'self' ${storage}`.trim(),
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  // Trust the file type we send. Never guess it from the contents.
  { key: "X-Content-Type-Options", value: "nosniff" },
  // Other sites learn only our domain, not the page someone came from.
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Shipboard never needs these, so no script on our pages can ask.
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=()",
  },
  // HTTPS only, for two years. Browsers read it over HTTPS only.
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains",
  },
];

const nextConfig: NextConfig = {
  /* config options here */
  // next build also puts what the server needs into .next/standalone: a
  // small server.js and only the packages it really uses. Our Dockerfile
  // runs that folder.
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  // Don't tell every visitor which framework we run.
  poweredByHeader: false,
  async headers() {
    return [{ source: "/(.*)", headers: securityHeaders }];
  },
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

export default withSentryConfig(nextConfig, {
  // Which Sentry project gets our source maps and releases. On Vercel, the
  // Sentry integration set all three. Without a token, nothing is uploaded.
  org: process.env.SENTRY_ORG,
  project: process.env.SENTRY_PROJECT,
  authToken: process.env.SENTRY_AUTH_TOKEN,
  // Print what the build uploads only in CI: Vercel and GitHub set CI.
  silent: !process.env.CI,
  // Otherwise every build, our CI tests too, sends data about the plugin
  // itself to Sentry.
  telemetry: false,
});
