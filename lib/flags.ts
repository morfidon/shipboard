import "server-only";
import { eq } from "drizzle-orm";
import { flag } from "flags/next";
import { db } from "@/db";
import { featureFlag } from "@/db/schema";
import { getCurrentUser } from "@/lib/current-user";
import { isRolledOut } from "@/lib/rollout";

// Who a flag decides for: the person signed in.
type Entities = { user: { id: string } };

// getCurrentUser() reads the session once per request, however many flags
// ask, and sends anyone without one to the sign-in page.
async function identify(): Promise<Entities> {
  const { id } = await getCurrentUser();
  return { user: { id } };
}

// How many people get the feature, from 0 to 100: the flag's row in our
// database, read on every request. A flag without a row is off.
async function percentFor(key: string): Promise<number> {
  const [row] = await db
    .select({ percent: featureFlag.percent })
    .from(featureFlag)
    .where(eq(featureFlag.key, key));
  return row?.percent ?? 0;
}

// The My issues card on the dashboard. If the database can't answer, the
// Flags SDK uses defaultValue: the card stays hidden, the page still works.
export const myIssuesFlag = flag<boolean, Entities>({
  key: "my-issues",
  description: "The My issues card on the dashboard",
  defaultValue: false,
  identify,
  async decide({ entities }) {
    if (!entities) return false;
    const percent = await percentFor("my-issues");
    return isRolledOut("my-issues", entities.user.id, percent);
  },
});
