import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  normalizePaymentDisplayStatus,
  REVENUE_PAYMENT_STATUSES,
} from "../src/lib/payment-status";

describe("payment-status", () => {
  it("counts only completed payments toward revenue", () => {
    assert.deepEqual(REVENUE_PAYMENT_STATUSES, ["completed"]);
  });

  it("maps completed to paid and passes through other statuses", () => {
    assert.equal(normalizePaymentDisplayStatus("completed"), "paid");
    assert.equal(normalizePaymentDisplayStatus("pending"), "pending");
    assert.equal(normalizePaymentDisplayStatus("refunded"), "refunded");
  });
});
