// Next.js calls register once, when a server starts (next dev, next start),
// and waits for it before the first request. next build doesn't call it.
export async function register() {
  // Next.js builds this file for its Edge runtime too, which we don't use.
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
  }
}
