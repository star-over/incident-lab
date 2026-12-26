import { expect, test } from "vitest";
import { calculateCart } from "../src/cart.ts";

test("saved cart excludes discontinued products from lines and total", () => {
  const cart = calculateCart([
    { productId: 1, quantity: 1 },
    { productId: 4, quantity: 1 },
  ]);
  expect(cart).toMatchObject({
    lines: [{ productId: 1, quantity: 1, subtotal: 240000 }],
    total: 240000,
  });
});
