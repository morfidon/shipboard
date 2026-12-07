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
  // No retries: a check that fails once in a while is a problem to find,
  // not to hide. Each failed test keeps its trace instead.
  reporter: [["list"], ["html", { open: "never" }]],
  use: {
    baseURL,
    trace: "retain-on-failure",
  },
  projects: [{ name: "chromium", use: { ...devices["Desktop Chrome"] } }],
});
