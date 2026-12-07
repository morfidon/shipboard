import { defineConfig, devices } from "@playwright/test";

// The tests tagged @smoke, against an app that already runs somewhere:
// production, our Docker stack or a local build. So no test servers and no
// test database here. The address comes from the command line:
//   pnpm test:smoke <address>
// and scripts/smoke-browser.ts hands it to us in SMOKE_URL.
const baseURL = process.env.SMOKE_URL;
if (!baseURL) {
  throw new Error(
    "Which address? For example: pnpm test:smoke http://localhost:8080",
  );
}

export default defineConfig({
  testDir: "./e2e",
  // Only the smoke tests. The others sign in as our seeded people.
  grep: /@smoke/,
  // A live app can drop one request: one more try, with a trace of it.
  retries: 1,
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "on-first-retry",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
