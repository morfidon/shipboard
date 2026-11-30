import { env } from "@/lib/env";

// Where the app runs, as a full address. Social previews, the sitemap and
// robots.txt need it. Better Auth builds its links from the same setting.
export const siteUrl = env.BETTER_AUTH_URL;
