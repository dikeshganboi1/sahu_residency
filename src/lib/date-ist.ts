const IST_TIMEZONE = "Asia/Kolkata";

/**
 * Returns the current billing month in Asia/Kolkata (IST) as "YYYY-MM".
 */
export function getCurrentIstBillingMonth(now: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

/**
 * Returns the current year in Asia/Kolkata (IST) as a 4-digit string.
 */
export function getCurrentIstYear(now: Date = new Date()): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: IST_TIMEZONE,
    year: "numeric",
  }).format(now);
}

/**
 * Computes a due Date (in UTC representing IST midnight) for a YYYY-MM billing month and dueDay (1-28).
 */
export function computeDueDateForMonth(
  billingMonth: string,
  dueDay: number
): Date {
  const [yearStr, monthStr] = billingMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const safeDay = Math.min(28, Math.max(1, Math.trunc(dueDay)));
  // IST is UTC+05:30 (330 minutes ahead)
  return new Date(Date.UTC(year, month - 1, safeDay, 0, 0, 0) - 330 * 60_000);
}

/**
 * Formats a Date or ISO string into "DD MMM YYYY" in Asia/Kolkata (IST).
 */
export function formatIstDate(dateInput: Date | string): string {
  const date = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

/**
 * Formats a "YYYY-MM" billing month string into "MMM YYYY" (e.g., "Dec 2026").
 */
export function formatBillingMonth(billingMonth: string): string {
  const [y, m] = billingMonth.split("-").map(Number);
  if (!y || !m) return billingMonth;
  const date = new Date(Date.UTC(y, m - 1, 15));
  return new Intl.DateTimeFormat("en-IN", {
    timeZone: IST_TIMEZONE,
    month: "short",
    year: "numeric",
  }).format(date);
}
