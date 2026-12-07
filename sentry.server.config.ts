import * as Sentry from "@sentry/nextjs";
import { beforeBreadcrumb, beforeSend } from "./lib/sentry-filters";

// Sentry on our server: errors, and a trace of every request. Only a
// production build reports. next dev never does, even with a DSN.
if (process.env.NODE_ENV === "production") {
  Sentry.init({
    // NEXT_PUBLIC_: the build writes the value in, for the server too.
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    tracesSampleRate: 1,
    // Takes the browser's events at our own address, and passes on only
    // the ones for our DSN.
    integrations: [Sentry.serveTunnelIntegration()],
    // By default, Sentry also collects the IP address of every visitor,
    // their cookies, the bodies of requests and answers, the query of each
    // address, the data of database queries, and the local variables of the
    // function that failed. We keep only what we need to find a bug.
    dataCollection: {
      userInfo: false,
      cookies: false,
      // Header names stay. The values of the ones that can say who or where
      // a visitor is, like x-vercel-ip-city, don't (the Sentry docs list).
      httpHeaders: {
        request: { deny: ["forwarded", "-ip", "remote-", "via", "-user"] },
      },
      httpBodies: [],
      urlQueryParams: false,
      databaseQueryData: false,
      stackFrameVariables: false,
    },
    // Drizzle writes the values of a failed query, like a session token,
    // into its error message. These two cut them off (lib/sentry-filters.ts).
    beforeSend,
    beforeBreadcrumb,
  });
}
