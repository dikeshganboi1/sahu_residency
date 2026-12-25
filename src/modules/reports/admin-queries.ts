import { requireAdminSession } from "@/lib/auth/session";
import { formatBillingMonth, getCurrentIstYear } from "@/lib/date-ist";
import { connectToDatabase } from "@/lib/db/connect";
import {
  DepositTransactionModel,
  ExpenseModel,
  PaymentModel,
  RentInvoiceModel,
  RoomModel,
} from "@/lib/db/models";

export interface MonthlyReportRow {
  month: string; // YYYY-MM
  label: string;
  expectedInvoicedPaise: number;
  additionalChargesPaise: number;
  collectedCashPaise: number;
  expensesPaise: number;
  netOperatingCashFlowPaise: number;
}

export interface FinancialReportData {
  year: string;
  rows: MonthlyReportRow[];
  totals: {
    expectedInvoicedPaise: number;
    additionalChargesPaise: number;
    collectedCashPaise: number;
    expensesPaise: number;
    netOperatingCashFlowPaise: number;
    outstandingRentPaise: number;
    depositsNetHeldPaise: number;
  };
  occupancy: {
    occupiedRooms: number;
    totalActiveRooms: number;
    occupancyPercent: number;
  };
}

export interface CashFlowChartPoint {
  month: string;
  label: string;
  collectedRupees: number;
  expensesRupees: number;
}

function getIstMonthKey(date: Date): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);
  const y = parts.find((p) => p.type === "year")?.value ?? "2026";
  const m = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${y}-${m}`;
}

export async function getFinancialReport(
  yearInput?: string
): Promise<FinancialReportData> {
  await requireAdminSession();
  await connectToDatabase();

  const year =
    yearInput && /^\d{4}$/.test(yearInput) ? yearInput : getCurrentIstYear();

  const months = Array.from({ length: 12 }, (_, idx) => {
    const m = String(idx + 1).padStart(2, "0");
    return `${year}-${m}`;
  });

  const [invoices, openInvoices, payments, expenses, deposits, rooms] =
    await Promise.all([
      RentInvoiceModel.find({
        billingMonth: { $regex: `^${year}-` },
        status: { $ne: "void" },
      })
        .select("billingMonth totalPaise lineItems")
        .lean(),
      RentInvoiceModel.find({
        status: { $in: ["unpaid", "partial"] },
      })
        .select("totalPaise paidPaise")
        .lean(),
      PaymentModel.find({ isVoided: false })
        .select("paidAt amountPaise")
        .lean(),
      ExpenseModel.find().select("date amountPaise").lean(),
      DepositTransactionModel.find().select("type amountPaise").lean(),
      RoomModel.find({ isArchived: false })
        .select("availabilityStatus")
        .lean(),
    ]);

  const rowMap = new Map<string, MonthlyReportRow>();
  for (const m of months) {
    rowMap.set(m, {
      month: m,
      label: formatBillingMonth(m),
      expectedInvoicedPaise: 0,
      additionalChargesPaise: 0,
      collectedCashPaise: 0,
      expensesPaise: 0,
      netOperatingCashFlowPaise: 0,
    });
  }

  for (const inv of invoices) {
    const row = rowMap.get(inv.billingMonth);
    if (!row) continue;
    row.expectedInvoicedPaise += Math.trunc(inv.totalPaise);
    for (const item of inv.lineItems ?? []) {
      if (item.type !== "base_rent") {
        row.additionalChargesPaise += Math.trunc(item.amountPaise);
      }
    }
  }

  for (const p of payments) {
    const monthKey = getIstMonthKey(p.paidAt);
    const row = rowMap.get(monthKey);
    if (row) {
      row.collectedCashPaise += Math.trunc(p.amountPaise);
    }
  }

  for (const exp of expenses) {
    const monthKey = getIstMonthKey(exp.date);
    const row = rowMap.get(monthKey);
    if (row) {
      row.expensesPaise += Math.trunc(exp.amountPaise);
    }
  }

  const rows: MonthlyReportRow[] = [];
  let totalExpected = 0;
  let totalAdditional = 0;
  let totalCollected = 0;
  let totalExpenses = 0;

  for (const m of months) {
    const row = rowMap.get(m)!;
    row.netOperatingCashFlowPaise = row.collectedCashPaise - row.expensesPaise;
    rows.push(row);
    totalExpected += row.expectedInvoicedPaise;
    totalAdditional += row.additionalChargesPaise;
    totalCollected += row.collectedCashPaise;
    totalExpenses += row.expensesPaise;
  }

  let outstandingRentPaise = 0;
  for (const inv of openInvoices) {
    outstandingRentPaise += Math.max(
      0,
      Math.trunc(inv.totalPaise) - Math.trunc(inv.paidPaise)
    );
  }

  let depositsNetHeldPaise = 0;
  for (const tx of deposits) {
    if (tx.type === "collection") {
      depositsNetHeldPaise += Math.trunc(tx.amountPaise);
    } else {
      depositsNetHeldPaise -= Math.trunc(tx.amountPaise);
    }
  }

  const totalActiveRooms = rooms.length;
  const occupiedRooms = rooms.filter(
    (r) => r.availabilityStatus === "occupied"
  ).length;
  const occupancyPercent =
    totalActiveRooms > 0
      ? Math.round((occupiedRooms / totalActiveRooms) * 100)
      : 0;

  return {
    year,
    rows,
    totals: {
      expectedInvoicedPaise: totalExpected,
      additionalChargesPaise: totalAdditional,
      collectedCashPaise: totalCollected,
      expensesPaise: totalExpenses,
      netOperatingCashFlowPaise: totalCollected - totalExpenses,
      outstandingRentPaise,
      depositsNetHeldPaise: Math.max(0, depositsNetHeldPaise),
    },
    occupancy: {
      occupiedRooms,
      totalActiveRooms,
      occupancyPercent,
    },
  };
}

export async function getSixMonthCashFlowChartData(): Promise<
  CashFlowChartPoint[]
> {
  await requireAdminSession();
  await connectToDatabase();

  const now = new Date();
  const istParts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
  }).formatToParts(now);
  const currentYear = Number(
    istParts.find((p) => p.type === "year")?.value ?? "2026"
  );
  const currentMonth = Number(
    istParts.find((p) => p.type === "month")?.value ?? "1"
  );

  const monthKeys: string[] = [];
  for (let offset = 5; offset >= 0; offset--) {
    const d = new Date(Date.UTC(currentYear, currentMonth - 1 - offset, 15));
    const y = d.getUTCFullYear();
    const m = String(d.getUTCMonth() + 1).padStart(2, "0");
    monthKeys.push(`${y}-${m}`);
  }

  const [payments, expenses] = await Promise.all([
    PaymentModel.find({ isVoided: false })
      .select("paidAt amountPaise")
      .lean(),
    ExpenseModel.find().select("date amountPaise").lean(),
  ]);

  const collectedMap = new Map<string, number>();
  const expensesMap = new Map<string, number>();

  for (const p of payments) {
    const k = getIstMonthKey(p.paidAt);
    collectedMap.set(k, (collectedMap.get(k) ?? 0) + Math.trunc(p.amountPaise));
  }
  for (const e of expenses) {
    const k = getIstMonthKey(e.date);
    expensesMap.set(k, (expensesMap.get(k) ?? 0) + Math.trunc(e.amountPaise));
  }

  return monthKeys.map((k) => ({
    month: k,
    label: formatBillingMonth(k),
    collectedRupees: Math.round((collectedMap.get(k) ?? 0) / 100),
    expensesRupees: Math.round((expensesMap.get(k) ?? 0) / 100),
  }));
}
