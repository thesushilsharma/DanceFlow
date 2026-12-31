import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  formatDate,
  formatDateCustom,
  isFuture,
  isPast,
  isToday,
  parseDate,
  parseDateSafe,
  toLocal,
  toUTC,
} from "../src/lib/date";

describe("date utilities", () => {
  it("formats dates with predefined and custom patterns", () => {
    const sample = new Date(2026, 3, 10, 8, 30, 0);
    assert.equal(formatDate(sample, "TABLE"), "2026-04-10");
    assert.equal(formatDate(sample, "SHORT"), "Apr 10, 2026");
    assert.equal(formatDateCustom(sample, "yyyy/MM"), "2026/04");
  });

  it("parses ISO strings and handles null/undefined safely", () => {
    assert.equal(parseDateSafe(null), null);
    assert.equal(parseDateSafe(undefined), null);
    assert.equal(parseDateSafe(""), null);
    const parsed = parseDate("2026-01-15T10:30:00Z");
    assert.equal(parsed.toISOString(), "2026-01-15T10:30:00.000Z");
    assert.equal(
      parseDateSafe("2026-01-15")?.getFullYear(),
      2026,
    );
  });

  it("preserves calendar components across toUTC and toLocal", () => {
    const local = new Date(2026, 0, 15, 10, 30, 45);
    const utc = toUTC(local);
    assert.equal(utc.getUTCFullYear(), 2026);
    assert.equal(utc.getUTCMonth(), 0);
    assert.equal(utc.getUTCDate(), 15);
    assert.equal(utc.getUTCHours(), 10);

    const roundTrip = toLocal(utc);
    assert.equal(roundTrip.getFullYear(), 2026);
    assert.equal(roundTrip.getMonth(), 0);
    assert.equal(roundTrip.getDate(), 15);
    assert.equal(roundTrip.getHours(), 10);
  });

  it("evaluates isPast, isFuture, and isToday accurately", () => {
    const now = new Date();
    assert.equal(isToday(now), true);
    assert.equal(isPast("2000-01-01"), true);
    assert.equal(isFuture("2999-01-01"), true);
  });
});
