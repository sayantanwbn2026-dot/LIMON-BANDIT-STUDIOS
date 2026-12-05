import { describe, expect, test } from "bun:test";
import { mergeLines } from "./cart";

/* Signing in folds the guest basket into the account's (lib/cart). */
describe("guest basket merge", () => {
  test("same product and size add up; different sizes stay separate lines", () => {
    const mine = [{ productId: "p01", size: "M", qty: 1 }];
    const guest = [
      { productId: "p01", size: "M", qty: 2 },
      { productId: "p01", size: "L", qty: 1 },
      { productId: "p07", size: null, qty: 1 },
    ];
    expect(mergeLines(mine, guest)).toEqual([
      { productId: "p01", size: "M", qty: 3 },
      { productId: "p01", size: "L", qty: 1 },
      { productId: "p07", size: null, qty: 1 },
    ]);
  });

  test("does not change either input", () => {
    const mine = [{ productId: "p01", size: "M", qty: 1 }];
    const guest = [{ productId: "p01", size: "M", qty: 1 }];
    mergeLines(mine, guest);
    expect(mine[0].qty).toBe(1);
    expect(guest[0].qty).toBe(1);
  });

  test("an empty account basket takes the guest's as it is", () => {
    const guest = [{ productId: "p07", size: null, qty: 2 }];
    expect(mergeLines([], guest)).toEqual(guest);
  });
});
