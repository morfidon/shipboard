import { createHash } from "node:crypto";

// A number from 0 to 99 for one person and one flag: their place in line.
// A hash of the two gives the same number every time, on every server,
// with nothing stored. A flag at 5 percent is on for the numbers 0 to 4.
// The flag's key is part of the hash, so every flag picks its own people:
// the same few don't get every new feature first.
export function bucketOf(flagKey: string, userId: string): number {
  const hash = createHash("sha256").update(`${flagKey}:${userId}`).digest();
  return hash.readUInt32BE(0) % 100;
}

// Is the flag on for this person? A wider rollout keeps everyone who had
// it: a number under 5 is under 20 too.
export function isRolledOut(
  flagKey: string,
  userId: string,
  percent: number,
): boolean {
  return bucketOf(flagKey, userId) < percent;
}
