import { env } from "@/lib/env";

// Where the app runs, as a full address. Social previews, the sitemap and
// robots.txt need it. Better Auth builds its links from the same setting.
export const siteUrl = env.BETTER_AUTH_URL;

// Which version is live: the first 7 characters of the commit this build
// came from, like Git shows them. Only a deployment from Git has one.
export const release = env.VERCEL_GIT_COMMIT_SHA?.slice(0, 7);
