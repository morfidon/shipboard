import { expect, test, type Page } from "@playwright/test";

// Smoke tests: what a visitor without an account sees. They never sign in
// and never write, so they're safe on any address, production too:
//
//   pnpm test:smoke https://shipboard-ndjh.vercel.app
//
// They use Playwright's own test(), not ours from ./test: ours needs the
// test database, and a deployed app has none.

// A browser runs our JavaScript too. Anything it refuses or can't load
// shows up as an error in its console.
function consoleErrors(page: Page) {
  const errors: string[] = [];
  page.on("console", (message) => {
    if (message.type() === "error") errors.push(message.text());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  return errors;
}

test(
  "the home page loads without errors",
  { tag: "@smoke" },
  async ({ page }) => {
    const errors = consoleErrors(page);
    await page.goto("/");

    await expect(
      page.getByRole("heading", { name: "Shipboard" }),
    ).toBeVisible();
    await expect(page.getByRole("link", { name: "Get started" })).toBeVisible();
    expect(errors).toEqual([]);
  },
);

test("the sign-in page shows its form", { tag: "@smoke" }, async ({ page }) => {
  const errors = consoleErrors(page);
  await page.goto("/sign-in");

  await expect(
    page.getByRole("heading", { name: "Sign in to Shipboard" }),
  ).toBeVisible();
  await expect(page.getByLabel("Email")).toBeVisible();
  await expect(page.getByLabel("Password")).toBeVisible();
  expect(errors).toEqual([]);
});

test(
  "the dashboard sends a visitor without a session to sign-in",
  { tag: "@smoke" },
  async ({ page }) => {
    await page.goto("/dashboard");

    await expect(page).toHaveURL("/sign-in");
  },
);

test(
  "the health check says the database answers",
  { tag: "@smoke" },
  async ({ request }) => {
    const response = await request.get("/api/health");

    expect(response.status()).toBe(200);
    expect(await response.json()).toEqual({ status: "ok", database: "up" });
  },
);
