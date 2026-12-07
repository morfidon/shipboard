import journal from "@/drizzle/meta/_journal.json";

// The newest migration of our code: the last entry in drizzle's list of our
// migrations, with the time drizzle-kit made it. The database keeps that
// time for each one it ran. An import, not a file read: the build packs the
// list into our code. A deployed app runs only what the build packed, and
// neither Vercel nor our Docker image has a drizzle folder next to it.
export function newestMigrationInCode(): number {
  return journal.entries[journal.entries.length - 1].when;
}
