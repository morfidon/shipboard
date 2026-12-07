import * as Sentry from "@sentry/nextjs";

// Next.js calls register once, when a server starts (next dev, next start),
// and waits for it before the first request. next build doesn't call it.
export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    try {
      // Loading our settings checks every one of them.
      await import("./lib/env");
    } catch (error) {
      // Stop the server now, with the whole list, instead of failing on a
      // click later. A thrown error alone leaves next start running.
      console.error(error instanceof Error ? error.message : error);
      process.exit(1);
    }
    await import("./sentry.server.config");
  }
  // Next.js builds this file for its Edge runtime too. None of our code
  // runs there today.
  if (process.env.NEXT_RUNTIME === "edge") {
    await import("./sentry.edge.config");
  }
}

// Next.js hands every error on our server to this function: from Server
// Components, Route Handlers, Server Actions and our proxy. Sentry sends it.
export const onRequestError = Sentry.captureRequestError;
