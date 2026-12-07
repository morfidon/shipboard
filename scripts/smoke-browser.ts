// Our @smoke tests in a real browser, against any address, like pnpm smoke:
//
//   pnpm test:smoke https://shipboard-ndjh.vercel.app
//   pnpm test:smoke http://localhost:8080
//
// Playwright has no option for the address, so this script hands it over in
// SMOKE_URL, and playwright.smoke.config.ts reads it from there.
import { spawnSync } from "node:child_process";
import { argv, env, execPath, exit } from "node:process";

const site = argv[2]?.replace(/\/+$/, "");
if (!site) {
  console.error(
    "Which address? For example: pnpm test:smoke http://localhost:8080",
  );
  exit(1);
}

const playwright = spawnSync(
  execPath,
  [
    "node_modules/@playwright/test/cli.js",
    "test",
    "--config",
    "playwright.smoke.config.ts",
  ],
  { stdio: "inherit", env: { ...env, SMOKE_URL: site } },
);
exit(playwright.status ?? 1);
