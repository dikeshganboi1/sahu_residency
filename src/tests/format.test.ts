import { describe, expect, it } from "vitest";
import { formatPaiseToINR } from "@/lib/format";

describe("formatPaiseToINR", () => {
  it("formats whole rupee amounts without decimals", () => {
    expect(formatPaiseToINR(500000)).toBe("₹5,000");
    expect(formatPaiseToINR(12500000)).toBe("₹1,25,000");
  });

  it("formats fractional paise amounts with two decimals", () => {
    expect(formatPaiseToINR(500050)).toBe("₹5,000.50");
    expect(formatPaiseToINR(105)).toBe("₹1.05");
  });

  it("handles zero and negative amounts cleanly", () => {
    expect(formatPaiseToINR(0)).toBe("₹0");
    expect(formatPaiseToINR(-250000)).toBe("-₹2,500");
    expect(formatPaiseToINR(-15075)).toBe("-₹150.75");
  });

  it("truncates non-integer inputs to integer paise", () => {
    expect(formatPaiseToINR(100099.9)).toBe("₹1,000.99");
  });
});
