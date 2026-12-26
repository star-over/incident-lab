import { expect, test } from "vitest";
import { spawn } from "node:child_process";
import { once } from "node:events";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline";

test("excludes inactive products from saved cart lines and total", async () => {
  const dir = await mkdtemp(join(tmpdir(), "saved-cart-"));
  const child = spawn(process.execPath, ["src/server.ts"], {
    env: { ...process.env, DATA_DIR: dir, HOST: "127.0.0.1", PORT: "0" },
  });
  try {
    const output = createInterface({ input: child.stdout });
    for await (const line of output) {
      const { listening } = JSON.parse(line);
      if (!listening) continue;
      const response = await fetch(`http://127.0.0.1:${listening.port}/api/cart?saved=1`);
      expect(response.status).toBe(200);
      const cart = await response.json();
      expect(cart.lines).toHaveLength(1);
      expect(cart.lines[0]).toMatchObject({ productId: 1, quantity: 1, subtotal: 240000 });
      expect(cart.total).toBe(240000);
      return;
    }
    throw new Error("Server exited before listening");
  } finally {
    if (child.exitCode === null && child.signalCode === null) {
      const stopped = once(child, "exit");
      child.kill("SIGTERM");
      await stopped;
    }
    await rm(dir, { recursive: true, force: true });
  }
});
