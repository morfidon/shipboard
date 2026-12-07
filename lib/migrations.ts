import { readMigrationFiles } from "drizzle-orm/migrator";

// The newest migration of our code. drizzle's own migrate() reads the same
// list, from the same folder: every SQL file in drizzle, with the time
// drizzle-kit made it. The database keeps that time for each one it ran.
export function newestMigrationInCode(): number {
  const migrations = readMigrationFiles({ migrationsFolder: "drizzle" });
  return migrations[migrations.length - 1].folderMillis;
}
