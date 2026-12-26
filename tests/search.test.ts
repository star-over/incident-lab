import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";
import { expect, test } from "vitest";
import { searchUrl } from "../public/api.js";

test("client search finds partial product names regardless of case", async () => {
  const dir = await mkdtemp(join(tmpdir(), "search-test-"));
  const child = spawn(process.execPath, ["src/server.ts"], {
    env: { ...process.env, DATA_DIR: dir, HOST: "127.0.0.1", PORT: "0" },
  });
  try {
    const lines = createInterface({ input: child.stdout });
    const [line] = await once(lines, "line");
    const base = `http://127.0.0.1:${JSON.parse(line).listening.port}`;
    for (const term of ["Книга", "кНИг"]) {
      const response = await fetch(`${base}${searchUrl(term)}`);
      expect(response.status).toBe(200);
      expect(await response.json()).toMatchObject({
        products: [{ id: 1, name: "Книга об архитектуре" }],
      });
    }
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, "exit");
      child.kill("SIGTERM");
      await stopped;
    }
    await rm(dir, { recursive: true, force: true });
  }
});
