import { connection } from "next/server";
import { checkDatabase } from "@/lib/data";

// How long the database may take to answer. After this, we call it down.
const TIME_LIMIT_MS = 3_000;

// GET /api/health: can the app reach its database right now? Our smoke test
// asks it after every deploy. 200 when the database answers, 503 when it
// doesn't. The answer never says why: the reason stays in our server log.
export async function GET() {
  // Wait for a real request, so the build never runs this check.
  await connection();

  try {
    await checkDatabase(TIME_LIMIT_MS);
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
