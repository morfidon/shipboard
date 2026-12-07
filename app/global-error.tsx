"use client";

import * as Sentry from "@sentry/nextjs";
import { useEffect } from "react";

// When even the root layout fails, Next.js shows this page in place of the
// whole app, so it brings its own html and body. It reports the error first.
export default function GlobalError({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    Sentry.captureException(error);
  }, [error]);

  return (
    <html lang="en">
      <body>
        <h1>Something went wrong</h1>
        <p>We could not load this page. Please try again.</p>
        <button type="button" onClick={() => retry()}>
          Try again
        </button>
      </body>
    </html>
  );
}
