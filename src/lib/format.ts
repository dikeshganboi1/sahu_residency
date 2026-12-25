const inrWholeFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0,
});

const inrDecimalFormatter = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

/**
 * Formats an integer amount in paise to an Indian Rupee (INR) currency string
 * using integer arithmetic only (no floating-point division for rounding).
 */
export function formatPaiseToINR(paise: number): string {
  const safePaise = Math.trunc(paise);
  const isNegative = safePaise < 0;
  const absPaise = Math.abs(safePaise);

  const wholeRupees = Math.floor(absPaise / 100);
  const remainingPaise = absPaise % 100;

  if (remainingPaise === 0) {
    return inrWholeFormatter.format(isNegative ? -wholeRupees : wholeRupees);
  }

  const decimalValue = wholeRupees + remainingPaise / 100;
  return inrDecimalFormatter.format(
    isNegative ? -decimalValue : decimalValue
  );
}
