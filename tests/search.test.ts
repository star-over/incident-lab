import { expect, test } from "vitest";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { searchUrl } from "../public/api.js";

test("client search finds the book by Cyrillic name and mixed-case substring", async () => {
  const dir = await mkdtemp(join(tmpdir(), "search-test-"));
  const child = spawn(process.execPath, ["src/server.ts"], {
    env: { ...process.env, DATA_DIR: dir, HOST: "127.0.0.1", PORT: "0" },
    stdio: ["ignore", "pipe", "inherit"],
  });
  try {
    const lines = createInterface({ input: child.stdout });
    const [line] = await once(lines, "line", { signal: AbortSignal.timeout(4000) });
    const base = `http://127.0.0.1:${JSON.parse(line).listening.port}`;
    for (const term of ["Книга", "АрХиТ"]) {
      const response = await fetch(`${base}${searchUrl(term)}`);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        products: [{ id: 1, name: "Книга об архитектуре" }],
      });
    }
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, "exit");
      child.kill();
      await stopped;
    }
    await rm(dir, { recursive: true, force: true });
  }
});
