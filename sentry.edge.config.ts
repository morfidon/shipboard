import * as Sentry from "@sentry/nextjs";
import { beforeBreadcrumb, beforeSend } from "./lib/sentry-filters";

// Sentry for the Edge runtime. None of our code runs there today, but
// Next.js builds our instrumentation for it too, so it's ready if a route
// ever does.
if (process.env.NODE_ENV === "production") {
  Sentry.init({
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 1,
    integrations: [Sentry.serveTunnelIntegration()],
    // The same as on our server, without local variables: only Node.js can
    // read them.
    dataCollection: {
      userInfo: false,
      cookies: false,
      httpHeaders: {
        request: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
      },
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
    },
    beforeSend,
    beforeBreadcrumb,
  });
}
