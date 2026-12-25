import { Suspense } from "react";
import { connection } from "next/server";
import { getCurrentIstYear } from "@/lib/date-ist";
import { getFinancialReport } from "@/modules/reports/admin-queries";
import { AdminReportsView } from "@/modules/reports/components/admin-reports-view";

async function ReportsContent({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  await connection();
  const { year } = await searchParams;
  const currentYear = Number(getCurrentIstYear());
  const years = [
    String(currentYear),
    String(currentYear - 1),
    String(currentYear - 2),
  ];

  const report = await getFinancialReport(year);

  return <AdminReportsView report={report} years={years} />;
}

export default function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Financial Reports
        </h1>
        <p className="text-sm text-muted-foreground">
          Invoiced vs. cash-basis rental income, expenses, occupancy, and
          separate security deposit balances.
        </p>
      </div>

      <Suspense
        fallback={
          <div className="h-64 rounded-xl border border-border bg-card" />
        }
      >
        <ReportsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
