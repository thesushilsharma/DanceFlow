import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { syncEnrollmentsForClassPayment } from "../src/lib/payment-enrollments";
import {
  parseClassLineItems,
  prepareClassPaymentLines,
  splitDiscountAcrossLines,
} from "../src/lib/payment-line-items";

function makeTx(selectResults: unknown[][]) {
  const updates: unknown[] = [];
  const inserts: unknown[] = [];

  return {
    updates,
    inserts,
    select: () => {
      const result = selectResults.shift() ?? [];
      const whereResult = Promise.resolve(result) as Promise<unknown[]> & {
        limit: (count: number) => Promise<unknown[]>;
      };
      whereResult.limit = () => Promise.resolve(result);
      return {
        from: () => ({
          where: () => whereResult,
        }),
      };
    },
    update: () => ({
      set: (values: unknown) => {
        updates.push(values);
        return { where: async () => undefined };
      },
    }),
    insert: () => ({
      values: async (values: unknown) => {
        inserts.push(values);
      },
    }),
  };
}

describe("parseClassLineItems", () => {
  it("returns [] for null, empty, invalid JSON, or non-array payloads", () => {
    assert.deepEqual(parseClassLineItems(null), []);
    assert.deepEqual(parseClassLineItems("   "), []);
    assert.deepEqual(parseClassLineItems("{bad json"), []);
    assert.deepEqual(parseClassLineItems(JSON.stringify({ classId: "a" })), []);
  });

  it("drops malformed or non-positive entries and normalizes optional fields", () => {
    const parsed = parseClassLineItems(
      JSON.stringify([
        null,
        { classId: " ", amount: 100 },
        { classId: "class-zero", amount: 0 },
        { classId: "class-neg", amount: -10 },
        { classId: "class-nan", amount: "abc" },
        {
          classId: " class-ok ",
          sessionId: " session-1 ",
          offerId: " offer-1 ",
          amount: "120.5",
          discountAmount: "-5",
        },
      ]),
    );

    assert.deepEqual(parsed, [
      {
        classId: "class-ok",
        sessionId: "session-1",
        amount: 120.5,
        offerId: "offer-1",
        discountAmount: 0,
      },
    ]);
  });
});

describe("splitDiscountAcrossLines", () => {
  it("returns [] when subtotal is zero", () => {
    assert.deepEqual(
      splitDiscountAcrossLines([{ classId: "a", amount: 0 }], 10),
      [],
    );
  });

  it("places rounding remainders on the last line", () => {
    const split = splitDiscountAcrossLines(
      [
        { classId: "a", amount: 100 },
        { classId: "b", amount: 100 },
        { classId: "c", amount: 100 },
      ],
      10,
    );

    assert.deepEqual(
      split.map((l) => l.discountAmount),
      [3.33, 3.33, 3.34],
    );
    assert.equal(
      split.reduce((sum, l) => sum + l.discountAmount, 0),
      10,
    );
  });
});

describe("createPayment line-item preparation", () => {
  it("keeps class-scoped offers on only the discounted line", () => {
    const lines = parseClassLineItems(
      JSON.stringify([
        {
          classId: "class-a",
          sessionId: null,
          offerId: "offer-a",
          amount: 100,
          discountAmount: 10,
        },
        {
          classId: "class-b",
          sessionId: null,
          offerId: null,
          amount: 50,
          discountAmount: 0,
        },
      ]),
    );

    const prepared = prepareClassPaymentLines(lines, 10);

    assert.equal(prepared[0].offerId, "offer-a");
    assert.equal(prepared[0].discountAmount, 10);
    assert.equal(prepared[0].finalAmount, 90);
    assert.equal(prepared[1].offerId, null);
    assert.equal(prepared[1].discountAmount, 0);
    assert.equal(prepared[1].finalAmount, 50);
  });

  it("clamps line-scoped discounts so finalAmount never goes negative", () => {
    const prepared = prepareClassPaymentLines(
      [
        {
          classId: "class-a",
          sessionId: null,
          offerId: "offer-big",
          amount: 40,
          discountAmount: 100,
        },
      ],
      0,
    );

    assert.equal(prepared[0].discountAmount, 40);
    assert.equal(prepared[0].finalAmount, 0);
  });

  it("still splits legacy cart-level discounts across classes", () => {
    const prepared = prepareClassPaymentLines(
      [
        { classId: "class-a", sessionId: null, amount: 100 },
        { classId: "class-b", sessionId: null, amount: 50 },
      ],
      15,
    );

    assert.deepEqual(
      prepared.map((line) => ({
        classId: line.classId,
        discountAmount: line.discountAmount,
        finalAmount: line.finalAmount,
      })),
      [
        { classId: "class-a", discountAmount: 10, finalAmount: 90 },
        { classId: "class-b", discountAmount: 5, finalAmount: 45 },
      ],
    );
  });
});

describe("syncEnrollmentsForClassPayment", () => {
  it("links an existing enrollment to the payment without marking pending payments paid", async () => {
    const tx = makeTx([[{ id: "enrollment-1", paymentStatus: "pending" }]]);

    await syncEnrollmentsForClassPayment(
      tx,
      "student-1",
      { classId: "class-a", sessionId: null, paymentId: "payment-1" },
      "2026-05-20",
      false,
    );

    assert.equal(tx.inserts.length, 0);
    assert.equal(tx.updates.length, 1);
    assert.equal(
      (tx.updates[0] as { paymentId: string }).paymentId,
      "payment-1",
    );
    assert.equal(
      (tx.updates[0] as { paymentStatus: string }).paymentStatus,
      "pending",
    );
  });

  it("upgrades an existing pending enrollment to paid when completed", async () => {
    const tx = makeTx([[{ id: "enrollment-1", paymentStatus: "pending" }]]);

    await syncEnrollmentsForClassPayment(
      tx,
      "student-1",
      { classId: "class-a", sessionId: "session-1", paymentId: "payment-2" },
      "2026-05-20",
      true,
    );

    assert.equal(tx.inserts.length, 0);
    assert.equal(
      (tx.updates[0] as { paymentStatus: string }).paymentStatus,
      "paid",
    );
  });

  it("creates a paid class enrollment for completed payments", async () => {
    const tx = makeTx([
      [],
      [{ name: "Ballet", maxCapacity: 2 }],
      [{ count: 1 }],
    ]);

    await syncEnrollmentsForClassPayment(
      tx,
      "student-1",
      { classId: "class-a", sessionId: null, paymentId: "payment-1" },
      "2026-05-20",
      true,
    );

    assert.equal(tx.updates.length, 0);
    assert.deepEqual(tx.inserts[0], {
      studentId: "student-1",
      classId: "class-a",
      sessionId: null,
      paymentId: "payment-1",
      enrollmentDate: "2026-05-20",
      status: "active",
      paymentStatus: "paid",
    });
  });

  it("throws when the class is missing or at full capacity", async () => {
    const missingTx = makeTx([[], []]);
    await assert.rejects(
      syncEnrollmentsForClassPayment(
        missingTx,
        "student-1",
        { classId: "missing", sessionId: null, paymentId: "payment-1" },
        "2026-05-20",
        true,
      ),
      /One or more selected classes were not found/,
    );

    const fullTx = makeTx([
      [],
      [{ name: "Hip Hop", maxCapacity: 10 }],
      [{ count: 10 }],
    ]);
    await assert.rejects(
      syncEnrollmentsForClassPayment(
        fullTx,
        "student-1",
        { classId: "class-a", sessionId: null, paymentId: "payment-1" },
        "2026-05-20",
        true,
      ),
      /Hip Hop is at full capacity/,
    );
  });

  it("checks session existence and capacity for session enrollments", async () => {
    const missingSessionTx = makeTx([[], []]);
    await assert.rejects(
      syncEnrollmentsForClassPayment(
        missingSessionTx,
        "student-1",
        { classId: "class-a", sessionId: "session-missing", paymentId: "p-1" },
        "2026-05-20",
        true,
      ),
      /Selected session was not found/,
    );

    const fullSessionTx = makeTx([
      [],
      [{ name: "Batch A", maxCapacity: 5 }],
      [{ count: 5 }],
    ]);
    await assert.rejects(
      syncEnrollmentsForClassPayment(
        fullSessionTx,
        "student-1",
        { classId: "class-a", sessionId: "session-a", paymentId: "p-1" },
        "2026-05-20",
        true,
      ),
      /Batch A is at full capacity/,
    );

    const unlimitedSessionTx = makeTx([
      [],
      [{ name: "Open Batch", maxCapacity: null }],
    ]);
    await syncEnrollmentsForClassPayment(
      unlimitedSessionTx,
      "student-1",
      { classId: "class-a", sessionId: "session-open", paymentId: "p-2" },
      "2026-05-20",
      false,
    );
    assert.equal(unlimitedSessionTx.inserts.length, 1);
    assert.equal(
      (unlimitedSessionTx.inserts[0] as { paymentStatus: string })
        .paymentStatus,
      "pending",
    );
  });
});
