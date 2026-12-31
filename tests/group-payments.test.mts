import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { groupPaymentRows } from "../src/lib/group-payments";

function baseRow(
  overrides: Partial<Parameters<typeof groupPaymentRows>[0][number]> = {},
) {
  return {
    id: "pay-1",
    paymentGroupId: null,
    amount: "100.00",
    discountAmount: "0.00",
    paymentDate: "2026-05-20",
    status: "completed",
    paymentMethod: "cash",
    paymentType: "tuition",
    receiptNumber: null,
    referenceNumber: null,
    notes: null,
    studentId: "student-1",
    classId: "class-1",
    sessionId: null,
    studentFirstName: "Maya",
    studentLastName: "Rao",
    studentEmail: "maya@example.com",
    className: "Ballet",
    sessionName: null,
    offerTitle: null,
    ...overrides,
  };
}

describe("groupPaymentRows", () => {
  it("groups rows sharing paymentGroupId and sums amounts/discounts", () => {
    const groups = groupPaymentRows([
      baseRow({
        id: "p1",
        paymentGroupId: "grp-1",
        amount: "90.00",
        discountAmount: "10.00",
        className: "Ballet",
        sessionName: "Spring",
      }),
      baseRow({
        id: "p2",
        paymentGroupId: "grp-1",
        amount: "50.00",
        discountAmount: "5.00",
        classId: "class-2",
        className: "Jazz",
        sessionName: null,
      }),
    ]);

    assert.equal(groups.length, 1);
    assert.equal(groups[0].groupKey, "g:grp-1");
    assert.equal(groups[0].isGrouped, true);
    assert.equal(groups[0].totalAmount, 140);
    assert.equal(groups[0].totalDiscount, 15);
    assert.equal(groups[0].status, "paid");
    assert.equal(groups[0].classLabel, "Ballet (Spring) + Jazz");
    assert.deepEqual(groups[0].paymentIds, ["p1", "p2"]);
  });

  it("falls back to student + date + receiptNumber when paymentGroupId is missing", () => {
    const groups = groupPaymentRows([
      baseRow({ id: "p1", receiptNumber: "RCP-10" }),
      baseRow({
        id: "p2",
        receiptNumber: "RCP-10",
        className: "Ballet",
      }),
    ]);

    assert.equal(groups.length, 1);
    assert.equal(groups[0].groupKey, "r:student-1:2026-05-20:RCP-10");
    assert.equal(groups[0].classLabel, "Ballet");
  });

  it("keeps rows without groupId or receiptNumber separate and prioritizes pending/refunded status", () => {
    const groups = groupPaymentRows([
      baseRow({ id: "solo-1", className: null }),
      baseRow({
        id: "p-completed",
        paymentGroupId: "grp-status",
        status: "completed",
      }),
      baseRow({
        id: "p-pending",
        paymentGroupId: "grp-status",
        status: "pending",
      }),
      baseRow({
        id: "p-refunded",
        paymentGroupId: "grp-ref",
        status: "refunded",
      }),
    ]);

    assert.equal(groups.length, 3);
    assert.equal(groups[0].groupKey, "s:solo-1");
    assert.equal(groups[0].classLabel, "General");
    assert.equal(groups[1].status, "pending");
    assert.equal(groups[2].status, "refunded");
  });
});
