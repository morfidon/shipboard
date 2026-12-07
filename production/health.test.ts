import { createServer, type Socket } from "node:net";
import { afterEach, describe, expect, it } from "vitest";
import { base, startServer, startServerWith, stopServer } from "./server";

// Each test starts its own production server: with our test database, with
// a database address where nothing listens, and with a database that takes
// the connection and never says a word.
afterEach(stopServer);

// What /api/health answers, and how long the answer took.
async function askHealth() {
  const started = performance.now();
  const response = await fetch(`${base}/api/health`);
  return {
    status: response.status,
    body: await response.json(),
    seconds: (performance.now() - started) / 1000,
  };
}

describe("the health check", () => {
  it("says the database is up when it answers", async () => {
    await startServer();

    const answer = await askHealth();

    expect(answer.status).toBe(200);
    expect(answer.body).toEqual({ status: "ok", database: "up" });
  });

  it("says down, and nothing more, when the database is off", async () => {
    // Nothing listens on port 1.
    await startServerWith({
      DATABASE_URL: "postgres://shipboard:shipboard@127.0.0.1:1/shipboard_test",
    });

    const answer = await askHealth();

    expect(answer.status).toBe(503);
    // No error message, no stack, no address: only these two fields.
    expect(answer.body).toEqual({ status: "error", database: "down" });
  });

  it("says down within its time limit when the database hangs", async () => {
    // A stand-in that takes every connection and never answers.
    const sockets: Socket[] = [];
    const silent = createServer((socket) => sockets.push(socket));
    await new Promise<void>((resolve) => silent.listen(0, resolve));
    const { port } = silent.address() as { port: number };
    try {
      await startServerWith({
        DATABASE_URL: `postgres://shipboard:shipboard@127.0.0.1:${port}/shipboard_test`,
      });

      const answer = await askHealth();

      expect(answer.status).toBe(503);
      expect(answer.body).toEqual({ status: "error", database: "down" });
      // The time limit is 3 seconds; without it, this would wait forever.
      expect(answer.seconds).toBeLessThan(5);
    } finally {
      sockets.forEach((socket) => socket.destroy());
      silent.close();
    }
  });
});
