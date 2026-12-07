import { describe, expect, it } from "vitest";
import { bucketOf, isRolledOut } from "./rollout";

// 10,000 made-up people. Their ids never change, so neither do the numbers.
const people = Array.from({ length: 10_000 }, (_, i) => `user-${i}`);

// The share of our people the flag is on for, from 0 to 1.
function share(flagKey: string, percent: number) {
  const on = people.filter((id) => isRolledOut(flagKey, id, percent));
  return on.length / people.length;
}

describe("bucketOf", () => {
  it("gives the same person the same number every time", () => {
    for (const id of people.slice(0, 100)) {
      expect(bucketOf("my-issues", id)).toBe(bucketOf("my-issues", id));
    }
  });

  it("gives everyone a whole number from 0 to 99", () => {
    for (const id of people) {
      const bucket = bucketOf("my-issues", id);
      expect(Number.isInteger(bucket)).toBe(true);
      expect(bucket).toBeGreaterThanOrEqual(0);
      expect(bucket).toBeLessThanOrEqual(99);
    }
  });
});

describe("isRolledOut", () => {
  it("is on for nobody at 0 percent, and for everybody at 100", () => {
    expect(share("my-issues", 0)).toBe(0);
    expect(share("my-issues", 100)).toBe(1);
  });

  it("is on for about as many people as the percent says", () => {
    expect(share("my-issues", 5)).toBeGreaterThan(0.04);
    expect(share("my-issues", 5)).toBeLessThan(0.06);
    expect(share("my-issues", 50)).toBeGreaterThan(0.45);
    expect(share("my-issues", 50)).toBeLessThan(0.55);
  });

  it("keeps everyone who had it when the rollout grows", () => {
    const atFive = people.filter((id) => isRolledOut("my-issues", id, 5));

    expect(atFive.length).toBeGreaterThan(0);
    for (const id of atFive) {
      expect(isRolledOut("my-issues", id, 20)).toBe(true);
    }
  });

  it("picks other people for another flag", () => {
    const mine = people.filter((id) => isRolledOut("my-issues", id, 50));
    const other = people.filter((id) => isRolledOut("dark-mode", id, 50));

    expect(mine).not.toEqual(other);
  });
});
