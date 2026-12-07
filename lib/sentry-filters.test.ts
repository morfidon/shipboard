import { describe, expect, it } from "vitest";
import {
  beforeBreadcrumb,
  beforeSend,
  withoutQueryValues,
} from "./sentry-filters";

// What Drizzle throws when the session lookup fails: the query, then the
// values it ran with. The token is made up.
const query = 'Failed query: select "id" from "session" where "token" = $1';
const failed = `${query}\nparams: a-made-up-session-token`;

describe("withoutQueryValues", () => {
  it("keeps the query and cuts its values off", () => {
    expect(withoutQueryValues(failed)).toBe(query);
  });

  it("cuts values that run over several lines too", () => {
    const insert = 'Failed query: insert into "issue" ("title") values ($1)';
    expect(withoutQueryValues(`${insert}\nparams: Line one\nline two`)).toBe(
      insert,
    );
  });

  it("leaves every other message as it is", () => {
    expect(withoutQueryValues("Failed to get session")).toBe(
      "Failed to get session",
    );
    expect(withoutQueryValues("Bad request\nparams: page=2")).toBe(
      "Bad request\nparams: page=2",
    );
  });
});

describe("beforeSend", () => {
  it("cuts the values out of the error and the errors it wraps", () => {
    const event = beforeSend({
      type: undefined,
      exception: {
        values: [
          { type: "Error", value: "connect ECONNREFUSED 127.0.0.1:5432" },
          { type: "Error", value: failed },
          { type: "APIError", value: "Failed to get session" },
        ],
      },
    });

    expect(event.exception?.values?.map((e) => e.value)).toEqual([
      "connect ECONNREFUSED 127.0.0.1:5432",
      query,
      "Failed to get session",
    ]);
    expect(JSON.stringify(event)).not.toContain("a-made-up-session-token");
  });
});

describe("beforeBreadcrumb", () => {
  it("keeps only the message of a log line with query values", () => {
    const error = new Error(failed);
    const breadcrumb = beforeBreadcrumb({
      category: "console",
      level: "error",
      message: `ERROR [Better Auth]: ${String(error)}`,
      data: { arguments: ["ERROR [Better Auth]:", error], logger: "console" },
    });

    expect(breadcrumb.message).toBe(`ERROR [Better Auth]: Error: ${query}`);
    expect(breadcrumb.data).toBeUndefined();
  });

  it("leaves every other breadcrumb as it is", () => {
    const navigation = {
      category: "navigation",
      data: { from: "/", to: "/dashboard" },
    };
    expect(beforeBreadcrumb(navigation)).toBe(navigation);
  });
});
