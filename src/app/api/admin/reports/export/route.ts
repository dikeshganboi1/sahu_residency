import { NextResponse, type NextRequest } from "next/server";
import { getAdminSession } from "@/lib/auth/session";
import { getFinancialReport } from "@/modules/reports/admin-queries";

function paiseToDecimalString(paise: number): string {
  const safe = Math.trunc(paise);
  const abs = Math.abs(safe);
  const whole = Math.floor(abs / 100);
  const rem = abs % 100;
  return `${safe < 0 ? "-" : ""}${whole}.${String(rem).padStart(2, "0")}`;
}

export async function GET(request: NextRequest) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const year = request.nextUrl.searchParams.get("year") ?? undefined;
  const report = await getFinancialReport(year);

  const header = [
    "Month",
    "Expected Invoiced (INR)",
    "Additional Charges (INR)",
    "Collected Cash (INR)",
    "Property Expenses (INR)",
    "Net Operating Cash Flow (INR)",
  ].join(",");

  const lines = report.rows.map((r) =>
    [
      `"${r.label}"`,
      paiseToDecimalString(r.expectedInvoicedPaise),
      paiseToDecimalString(r.additionalChargesPaise),
      paiseToDecimalString(r.collectedCashPaise),
      paiseToDecimalString(r.expensesPaise),
      paiseToDecimalString(r.netOperatingCashFlowPaise),
    ].join(",")
  );

  const csv = [header, ...lines].join("\n");

  return new NextResponse(csv, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="sahu-residency-report-${report.year}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
