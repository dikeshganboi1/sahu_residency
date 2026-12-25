import { describe, expect, it } from "vitest";
import {
  computeDueDateForMonth,
  formatBillingMonth,
  formatIstDate,
  getCurrentIstBillingMonth,
  getCurrentIstYear,
} from "@/lib/date-ist";

describe("date-ist utilities", () => {
  it("computes IST billing month across UTC midnight boundary", () => {
    // 2026-03-31 20:00 UTC is 2026-04-01 01:30 IST
    const utcEvening = new Date("2026-03-31T20:00:00.000Z");
    expect(getCurrentIstBillingMonth(utcEvening)).toBe("2026-04");
    expect(getCurrentIstYear(utcEvening)).toBe("2026");
  });

  it("computes due date in IST and clamps dueDay between 1 and 28", () => {
    const due = computeDueDateForMonth("2026-05", 5);
    expect(formatIstDate(due)).toContain("05 May 2026");

    const clampedHigh = computeDueDateForMonth("2026-02", 31);
    expect(formatIstDate(clampedHigh)).toContain("28 Feb 2026");
  });

  it("formats billing month strings cleanly", () => {
    expect(formatBillingMonth("2026-12")).toBe("Dec 2026");
  });
});
