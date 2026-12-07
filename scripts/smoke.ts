// A smoke test: a quick check, right after a deploy, that Shipboard is up
// and answers its main pages as it should. Give it the address to check:
//
//   pnpm smoke https://shipboard-ndjh.vercel.app
//   pnpm smoke http://localhost:8080
//
// It never signs in. None of the pages it asks for touch the database, so
// the last check asks /api/health, which does.
import { argv, exit } from "node:process";

const site = argv[2]?.replace(/\/+$/, "");
if (!site) {
  console.error("Which address? For example: pnpm smoke http://localhost:8080");
  exit(1);
}

let failures = 0;

// One line per check: ok or FAIL, the path, and what came back.
function check(passed: boolean, path: string, saw: string) {
  console.log(`${passed ? "ok  " : "FAIL"}  ${path.padEnd(12)} ${saw}`);
  if (!passed) failures++;
}

// The server's own answer: no redirect is followed. And 10 seconds at most,
// so a server that hangs fails the test instead of hanging it.
async function get(path: string) {
  try {
    const response = await fetch(`${site}${path}`, {
      redirect: "manual",
      signal: AbortSignal.timeout(10_000),
    });
    return { response, body: await response.text() };
  } catch (error) {
    const reason = error instanceof Error ? (error.cause ?? error) : error;
    check(false, path, `no answer: ${String(reason)}`);
    return undefined;
  }
}

console.log(`Smoke test of ${site}`);

// The home page, and the version in its footer (only Vercel sets one).
const home = await get("/");
if (home) {
  const text = home.body.replaceAll("<!-- -->", "");
  const version = text.match(/Version ([0-9a-f]{7})\./)?.[1];
  check(
    home.response.status === 200 &&
      text.includes("Shipboard, the project tracker for small teams."),
    "/",
    `${home.response.status}, ${version ? `version ${version}` : "no version in the footer"}`,
  );

  // The security headers from next.config.ts, and no X-Powered-By.
  const missing = [
    "content-security-policy",
    "x-content-type-options",
    "referrer-policy",
    "permissions-policy",
    "strict-transport-security",
  ].filter((name) => !home.response.headers.has(name));
  const powered = home.response.headers.has("x-powered-by");
  check(
    missing.length === 0 && !powered,
    "headers",
    missing.length > 0
      ? `missing: ${missing.join(", ")}`
      : powered
        ? "X-Powered-By is back"
        : "all five, and no X-Powered-By",
  );
}

const signIn = await get("/sign-in");
if (signIn) {
  check(
    signIn.response.status === 200 &&
      signIn.body.includes("Sign in to Shipboard"),
    "/sign-in",
    String(signIn.response.status),
  );
}

// The home page is made during the build, so it can load even when our
// server can't start. Only the running server answers this one: our proxy
// sends a visitor without a session to sign-in.
const dashboard = await get("/dashboard");
if (dashboard) {
  // The answer may name the whole address or only the path. Either way, it
  // must lead to this site's sign-in page.
  const to = dashboard.response.headers.get("location") ?? "nowhere";
  check(
    dashboard.response.status === 307 &&
      new URL(to, site).href === `${site}/sign-in`,
    "/dashboard",
    `${dashboard.response.status} to ${to}`,
  );
}

// The build writes the app's address into robots.txt. It must be this
// address, or this build was given the wrong BETTER_AUTH_URL.
const robots = await get("/robots.txt");
if (robots) {
  const sitemap = robots.body.match(/Sitemap: (\S+)/)?.[1] ?? "none";
  check(
    robots.response.status === 200 && sitemap === `${site}/sitemap.xml`,
    "/robots.txt",
    `sitemap at ${sitemap}`,
  );
}

// The pages above come from the build or from our proxy. This one asks the
// database, so it fails when the database is stopped or doesn't answer.
const health = await get("/api/health");
if (health) {
  const database = health.body.match(/"database":"(\w+)"/)?.[1] ?? "unknown";
  check(
    health.response.status === 200 && database === "up",
    "/api/health",
    `${health.response.status}, database ${database}`,
  );
}

if (failures > 0) {
  console.log(`${failures} failed.`);
  exit(1);
}
console.log("All passed.");
