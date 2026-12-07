import type { Breadcrumb, ErrorEvent } from "@sentry/nextjs";

// Drizzle writes the values of a failed query into its error message:
// "Failed query: select ... where "session"."token" = $1", then a line
// "params: " with the session token itself. The query helps us find a
// bug, the values never do, so we cut them off.
export function withoutQueryValues(text: string): string {
  const query = text.indexOf("Failed query: ");
  const values = query === -1 ? -1 : text.indexOf("\nparams: ", query);
  return values === -1 ? text : text.slice(0, values);
}

// Before an error leaves for Sentry: the error, and every error it wraps.
export function beforeSend(event: ErrorEvent): ErrorEvent {
  for (const exception of event.exception?.values ?? []) {
    if (exception.value) {
      exception.value = withoutQueryValues(exception.value);
    }
  }
  return event;
}

// When a breadcrumb is made. A console breadcrumb also keeps the error
// that was logged, with the same values in it: that one keeps only its
// message.
export function beforeBreadcrumb(breadcrumb: Breadcrumb): Breadcrumb {
  if (!breadcrumb.message?.includes("Failed query: ")) {
    return breadcrumb;
  }
  return {
    ...breadcrumb,
    message: withoutQueryValues(breadcrumb.message),
    data: undefined,
  };
}
