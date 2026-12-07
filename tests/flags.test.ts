import { beforeEach, describe, expect, it, vi } from "vitest";
import { db } from "@/db";
import { featureFlag } from "@/db/schema";
import { getCurrentUser } from "@/lib/current-user";
import { myIssuesFlag } from "@/lib/flags";
import { isRolledOut } from "@/lib/rollout";

// The flag asks who is signed in. Tests make no request, so a mock answers.
vi.mock("@/lib/current-user", () => ({ getCurrentUser: vi.fn() }));

// 200 made-up people.
const people = Array.from({ length: 200 }, (_, i) => `user-${i}`);

// The flag's row, the way an UPDATE in the database would leave it.
async function setPercent(percent: number) {
  await db
    .insert(featureFlag)
    .values({ key: "my-issues", percent })
    .onConflictDoUpdate({ target: featureFlag.key, set: { percent } });
}

// One page load by this person. Every load is a new request, and the
// Flags SDK remembers a decision only for one request: it decides again.
async function loadAs(userId: string) {
  vi.mocked(getCurrentUser).mockResolvedValue({
    id: userId,
    name: "Someone",
    organizationId: "acme",
    role: "member",
  });
  return myIssuesFlag(new Request("http://localhost:3000/dashboard"));
}

// Everyone the flag is on for, one page load each.
async function whoGetsIt() {
  const on: string[] = [];
  for (const id of people) {
    if (await loadAs(id)) on.push(id);
  }
  return on;
}

describe("myIssuesFlag", () => {
  beforeEach(() => {
    vi.mocked(getCurrentUser).mockReset();
  });

  it("is off for everyone while the flag has no row", async () => {
    expect(await whoGetsIt()).toEqual([]);
  });

  it("is off for everyone at 0 percent, and on for everyone at 100", async () => {
    await setPercent(0);
    expect(await whoGetsIt()).toEqual([]);

    await setPercent(100);
    expect(await whoGetsIt()).toEqual(people);
  });

  it("is on for the people whose place in line is under the percent", async () => {
    await setPercent(20);

    expect(await whoGetsIt()).toEqual(
      people.filter((id) => isRolledOut("my-issues", id, 20)),
    );
  });

  it("gives one person the same answer on every page load", async () => {
    await setPercent(50);

    const answers: boolean[] = [];
    for (let load = 0; load < 20; load++) {
      answers.push(await loadAs("user-7"));
    }
    expect(answers).toEqual(Array(20).fill(answers[0]));
  });

  it("reads a new percent on the very next request", async () => {
    await setPercent(0);
    expect(await loadAs("user-7")).toBe(false);

    await setPercent(100);
    expect(await loadAs("user-7")).toBe(true);
  });
});
