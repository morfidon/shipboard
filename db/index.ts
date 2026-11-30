import { drizzle } from "drizzle-orm/node-postgres";
import { env } from "@/lib/env";
import * as schema from "./schema";

export const db = drizzle({
  // Missing only while next build runs, and the build never queries.
  connection: { connectionString: env.DATABASE_URL },
  schema,
  // Print every SQL query in the terminal while we develop.
  logger: process.env.NODE_ENV === "development",
});
