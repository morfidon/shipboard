import { readFile } from "node:fs/promises";

// The test servers' terminal is their inbox: the fake Resend prints every
// email they send (e2e/fake-resend.ts). Each test server's terminal goes to a
// file, and this reads the newest link sent to an address there, or
// undefined while there is none.
export async function newestLink(port: number, email: string) {
  const log = await readFile(`playwright/.servers/${port}.log`, "utf8");
  const line = log
    .split("\n")
    .filter((text) => text.includes(` ${email}`))
    .at(-1);
  return line?.match(/https?:\/\/\S+/)?.[0];
}
