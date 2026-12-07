import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach, expect, it } from "vitest";
import journal from "../drizzle/meta/_journal.json";
import { newestMigrationInCode } from "./migrations";

// A deployed app runs only what the build packed: on Vercel and in our
// Docker image, there is no drizzle folder next to it. CI runs our tests in
// the project folder, where there is one. So this test leaves the project
// folder for an empty one, the way a deployed app runs.
const projectFolder = process.cwd();
let emptyFolder: string;

beforeEach(() => {
  emptyFolder = mkdtempSync(path.join(tmpdir(), "shipboard-deployed-"));
  process.chdir(emptyFolder);
});

afterEach(() => {
  process.chdir(projectFolder);
  rmSync(emptyFolder, { recursive: true, force: true });
});

it("knows our newest migration without the drizzle folder", () => {
  expect(newestMigrationInCode()).toBe(journal.entries.at(-1)?.when);
});
