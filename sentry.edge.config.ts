import * as Sentry from "@sentry/nextjs";

// Sentry for the Edge runtime. None of our code runs there today, but
// Next.js builds our instrumentation for it too, so it's ready if a route
// ever does.
if (process.env.NODE_ENV === "production") {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 1,
    integrations: [Sentry.serveTunnelIntegration()],
  });
}
