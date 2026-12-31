import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { calculateVat } from "../src/lib/vat";

describe("calculateVat", () => {
  it("calculates VAT-exclusive amounts", () => {
    assert.deepEqual(calculateVat(100, 5, false), {
      netAmount: 100,
      vatAmount: 5,
      totalAmount: 105,
    });
  });

  it("calculates VAT-inclusive amounts with rounding to 2 decimals", () => {
    assert.deepEqual(calculateVat(105, 5, true), {
      netAmount: 100,
      vatAmount: 5,
      totalAmount: 105,
    });

    const result = calculateVat(100, 5, true);
    assert.equal(result.netAmount, 95.24);
    assert.equal(result.vatAmount, 4.76);
    assert.equal(result.totalAmount, 100);
  });

  it("handles zero VAT rate", () => {
    assert.deepEqual(calculateVat(75.5, 0), {
      netAmount: 75.5,
      vatAmount: 0,
      totalAmount: 75.5,
    });
  });
});
