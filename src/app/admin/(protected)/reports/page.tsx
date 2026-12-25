import { getCurrentIstYear } from "@/lib/date-ist";
import { getFinancialReport } from "@/modules/reports/admin-queries";
import { AdminReportsView } from "@/modules/reports/components/admin-reports-view";

export default async function AdminReportsPage({
  searchParams,
}: {
  searchParams: Promise<{ year?: string }>;
}) {
  const { year } = await searchParams;
  const currentYear = Number(getCurrentIstYear());
  const years = [
    String(currentYear),
    String(currentYear - 1),
    String(currentYear - 2),
  ];

  const report = await getFinancialReport(year);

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

      <AdminReportsView report={report} years={years} />
    </div>
  );
}
