import { z } from "zod";

// Every setting the server reads, in one place, each with a rule for what a
// good value looks like. instrumentation.ts loads this file when the server
// starts, so a missing or wrong setting stops the server right there.

// NODE_ENV comes from Next.js: development in next dev, production in
// next build and next start. Vitest sets it to test.
const production = process.env.NODE_ENV === "production";
// next build loads our server files too, to prerender pages. It never
// queries the database or calls Stripe, so it doesn't need their settings,
// and a build shouldn't carry secrets. Next.js sets NEXT_PHASE to this
// while it builds.
const building = process.env.NEXT_PHASE === "phase-production-build";

// Required when the server runs in production. Development and tests may
// leave it out: the code that needs it says so when it's used.
function requiredInProduction<T extends z.ZodType>(rule: T) {
  return production && !building ? rule : rule.optional();
}

// A full address, with http:// or https:// in front.
const webAddress = z.url({
  protocol: /^https?$/,
  error: "should be a full address, like https://shipboard.example.com",
});

const databaseAddress = z.url({
  protocol: /^postgres(ql)?$/,
  error: "should be an address like postgres://user:password@host:5432/name",
});

const rules = z.object({
  // Where our data lives. Only the build can do without it.
  DATABASE_URL: building ? databaseAddress.optional() : databaseAddress,
  // Better Auth signs session cookies with it. Without one, development
  // and tests use Better Auth's built-in secret, which anyone can read.
  BETTER_AUTH_SECRET: requiredInProduction(
    z.string().min(32, "should be at least 32 characters long"),
  ),
  // Where the app runs. The build writes it into robots.txt, the sitemap
  // and the social previews, so production needs it while building too.
  BETTER_AUTH_URL: production
    ? webAddress
    : webAddress.default("http://localhost:3000"),
  // Stripe: our secret key, and the secret it signs webhook events with.
  STRIPE_SECRET_KEY: requiredInProduction(z.string()),
  STRIPE_WEBHOOK_SECRET: requiredInProduction(
    z.string().startsWith("whsec_", "should start with whsec_"),
  ),
  // Email through Resend: its API key, and the address our emails come from.
  RESEND_API_KEY: requiredInProduction(
    z.string().startsWith("re_", "should start with re_"),
  ),
  EMAIL_FROM: requiredInProduction(
    z
      .string()
      .includes(
        "@",
        "should be an address, like Shipboard <onboarding@resend.dev>",
      ),
  ),
  // Set by Vercel on every deployment from Git: the commit it was built
  // from. Anywhere else there is none.
  VERCEL_GIT_COMMIT_SHA: z.string().optional(),
  // File storage that speaks S3.
  S3_ENDPOINT: requiredInProduction(webAddress),
  S3_REGION: requiredInProduction(z.string()),
  S3_BUCKET: requiredInProduction(z.string()),
  S3_ACCESS_KEY_ID: requiredInProduction(z.string()),
  S3_SECRET_ACCESS_KEY: requiredInProduction(z.string()),
});

// An empty line in a .env file (NAME=) counts as missing.
const values = Object.fromEntries(
  Object.entries(process.env).filter(([, value]) => value !== ""),
);

// On Vercel, every branch gets a preview with an address of its own, and
// Vercel hands it to the build and to the server. So a preview uses that
// address, unless we set one ourselves.
if (process.env.VERCEL_ENV === "preview" && process.env.VERCEL_BRANCH_URL) {
  values.BETTER_AUTH_URL ??= `https://${process.env.VERCEL_BRANCH_URL}`;
}

const result = rules.safeParse(values);
if (!result.success) {
  // Every problem at once, each with the setting's name. Never its value:
  // that could be a secret.
  const problems = result.error.issues.map((issue) => {
    const name = String(issue.path[0]);
    return `  ${name}: ${name in values ? issue.message : "missing"}`;
  });
  throw new Error(
    `These settings are missing or wrong:\n${problems.join("\n")}`,
  );
}

// Our settings, checked, with their types.
export const env = result.data;

// A setting that development and tests may leave out, read by the code
// that needs it now. In production, the server checked it at start.
export function required<Name extends keyof typeof env>(name: Name) {
  const value = env[name];
  if (value === undefined) {
    throw new Error(`${name} is missing. See .env.example.`);
  }
  return value;
}
