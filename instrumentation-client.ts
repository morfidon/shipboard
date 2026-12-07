import * as Sentry from "@sentry/nextjs";

// Sentry in the browser: the errors and page loads of real visitors. Only a
// production build reports. next dev never does, even with a DSN.
if (process.env.NODE_ENV === "production") {
  Sentry.init({
    // Where events go. A DSN is public on purpose: it can send events to
    // our project, never read them. The build writes it into our JavaScript.
    dsn: process.env.NEXT_PUBLIC_SENTRY_DSN,
    // Send events to our own address. Our server passes them on to Sentry.
    // Our Content Security Policy lets pages connect only to us and to our
    // file storage, and ad blockers often stop requests to Sentry itself.
    tunnel: true,
    // Keep every trace. A busy app keeps a share, like 0.1 for 10 percent.
    tracesSampleRate: 1,
    // By default, Sentry also collects the IP address of every visitor and
    // the query of each page address, the part after "?". We keep only what
    // we need to find a bug.
    dataCollection: {
      userInfo: false,
      urlQueryParams: false,
    },
  });
}

// Lets Sentry start a trace when a navigation starts.
export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
