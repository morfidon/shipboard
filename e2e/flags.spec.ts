import type { APIRequestContext } from "@playwright/test";
import { bucketOf } from "../lib/rollout";
import { expect, test as base } from "./test";

// Our test(), plus the flag's row in the worker's own database. The flag
// starts off, the way our migration leaves it, and goes back to off after.
const test = base.extend<{ setPercent: (percent: number) => Promise<void> }>({
  setPercent: async ({ db }, use) => {
    const setPercent = async (percent: number) => {
      await db.query(
        "update feature_flag set percent = $1 where key = 'my-issues'",
        [percent],
      );
    };
    await setPercent(0);
    await use(setPercent);
    await setPercent(0);
  },
});

// The whole dashboard as the server sends it. The request ends only when
// the stream does, so every part that streams in later is in it too.
async function dashboardHtml(request: APIRequestContext) {
  const response = await request.get("/dashboard");
  expect(response.ok()).toBe(true);
  // Without a session there's no card either: the sign-in page, or a
  // dashboard with nobody signed in. So make sure it's really the
  // dashboard, and that someone is signed in.
  expect(new URL(response.url()).pathname).toBe("/dashboard");
  const html = await response.text();
  expect(html).toContain("Sign out");
  return html;
}

test.describe("the My issues card", () => {
  // Signed in as Maya, the owner of Acme.
  test.use({ role: "owner" });

  test("shows only while the flag is on, with her own open issues", async ({
    page,
    setPercent,
  }) => {
    expect(await dashboardHtml(page.request)).not.toContain("My issues");

    // On for everyone: no deploy, no restart. The next request reads it.
    await setPercent(100);
    await page.goto("/dashboard");
    const card = page
      .locator('[data-slot="card"]')
      .filter({ has: page.getByRole("heading", { name: "My issues" }) });
    // Her four open issues from the seed, in any order.
    await expect(card.getByRole("listitem")).toHaveCount(4);
    for (const title of [
      "Add a cookie banner",
      "Add a newsletter sign-up",
      "Test on slow connections",
      "Build the sign-in screen",
    ]) {
      await expect(card.getByRole("link", { name: title })).toBeVisible();
    }
    // Her issue that's done, and an issue of Tom's: not on her card.
    await expect(card.getByText("Design the new home page")).toHaveCount(0);
    await expect(card.getByText("Write the first blog post")).toHaveCount(0);

    await setPercent(0);
    expect(await dashboardHtml(page.request)).not.toContain("My issues");
  });
});

test("two people at the same moment each get their own answer", async ({
  browser,
  server,
  db,
  setPercent,
}) => {
  // Three people from the seed, each with their place in line: 0 to 99.
  const people = await Promise.all(
    [
      { role: "owner", email: "maya@example.com" },
      { role: "member", email: "lena@example.com" },
      { role: "viewer", email: "priya@example.com" },
    ].map(async (person) => {
      const { rows } = await db.query(
        `select id from "user" where email = $1`,
        [person.email],
      );
      return { ...person, place: bucketOf("my-issues", rows[0].id) };
    }),
  );
  people.sort((a, b) => a.place - b.place);
  const first = people[0];
  const last = people[people.length - 1];
  // The seed makes new ids every time. If all three ever share one place,
  // there is nobody to compare: seed again.
  expect(first.place).toBeLessThan(last.place);

  // On for places below the last one: the first person is in, the last out.
  await setPercent(last.place);

  const contexts = await Promise.all(
    [first, last].map((person) =>
      browser.newContext({
        baseURL: server.url,
        storageState: `playwright/.auth/${person.role}-${server.port}.json`,
      }),
    ),
  );
  const [firstHtml, lastHtml] = await Promise.all(
    contexts.map((context) => dashboardHtml(context.request)),
  );
  expect(firstHtml).toContain("My issues");
  expect(lastHtml).not.toContain("My issues");

  // And in the browser too, for the one who has it.
  const page = await contexts[0].newPage();
  await page.goto("/dashboard");
  await expect(page.getByRole("heading", { name: "My issues" })).toBeVisible();
  await Promise.all(contexts.map((context) => context.close()));
});
