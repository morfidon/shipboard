import { connection } from "next/server";
import { newestMigrationInDatabase } from "@/lib/data";
import { newestMigrationInCode } from "@/lib/migrations";

// How long the database may take to answer. After this, we call it down.
const TIME_LIMIT_MS = 3_000;

// GET /api/health: can the app work with its database right now? Our smoke
// test asks it after every deploy. 200 when the database answers and has
// run our newest migration, 503 when it doesn't. The answer says only up,
// down or behind: the reason stays in our server log.
export async function GET() {
  // Wait for a real request, so the build never runs this check.
  await connection();
  // What our code needs. Outside the try: if this fails, the problem is in
  // our own code, not in the database.
  const ours = newestMigrationInCode();

  try {
    const theirs = await newestMigrationInDatabase(TIME_LIMIT_MS);
    if (theirs < ours) {
      // Our pages would ask for tables or columns that aren't there yet.
      console.error(
        "Health check: the database hasn't run our newest migration.",
      );
      return Response.json(
        { status: "error", database: "behind" },
        { status: 503, headers: { "Cache-Control": "no-store" } },
      );
    }
    return Response.json(
      { status: "ok", database: "up" },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    console.error("Health check: the database didn't answer.", error);
    return Response.json(
      { status: "error", database: "down" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
