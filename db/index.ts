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

// The pool keeps connections open between queries. When the database
// closes one that is waiting there (Neon does after 5 idle minutes), the
// pool drops it, opens a new one for the next query, and tells us here.
// Without a listener, Node.js counts it as an uncaught error.
db.$client.on("error", (error) => {
  console.error("An idle database connection closed:", error.message);
});
