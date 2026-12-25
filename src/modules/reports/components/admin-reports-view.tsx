"use client";

import { useRouter } from "next/navigation";
import { Download, Printer } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatPaiseToINR } from "@/lib/format";
import type { CashFlowChartPoint, FinancialReportData } from "../admin-queries";
import { CashFlowChart } from "./cash-flow-chart";

export function AdminReportsView({
  report,
  years,
}: {
  report: FinancialReportData;
  years: string[];
}) {
  const router = useRouter();

  const chartData: CashFlowChartPoint[] = report.rows.map((r) => ({
    month: r.month,
    label: r.label.split(" ")[0] ?? r.label,
    collectedRupees: Math.round(r.collectedCashPaise / 100),
    expensesRupees: Math.round(r.expensesPaise / 100),
  }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <div className="flex items-center gap-2">
          <span className="text-sm text-muted-foreground">Report Year:</span>
          <Select
            value={report.year}
            onValueChange={(val) => {
              if (val) router.push(`/admin/reports?year=${val}`);
            }}
          >
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {years.map((y) => (
                <SelectItem key={y} value={y}>
                  {y}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex gap-2">
          <Button
            type="button"
            variant="outline"
            onClick={() => window.print()}
          >
            <Printer className="h-4 w-4" />
            Print Report
          </Button>
          <a
            href={`/api/admin/reports/export?year=${report.year}&format=csv`}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-accent px-3.5 text-sm font-medium text-accent-foreground hover:bg-accent/90"
          >
            <Download className="h-4 w-4" />
            Export CSV
          </a>
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>
              Expected Rental Income ({report.year})
            </CardDescription>
            <CardTitle className="font-heading text-2xl">
              {formatPaiseToINR(report.totals.expectedInvoicedPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Invoiced (incl.{" "}
            {formatPaiseToINR(report.totals.additionalChargesPaise)} charges)
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>
              Actual Rent Collected ({report.year})
            </CardDescription>
            <CardTitle className="font-heading text-2xl text-status-available">
              {formatPaiseToINR(report.totals.collectedCashPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Cash basis (excludes deposits)
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Property Expenses ({report.year})</CardDescription>
            <CardTitle className="font-heading text-2xl text-status-overdue">
              {formatPaiseToINR(report.totals.expensesPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Operating expenses recorded
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>
              Net Operating Cash Flow ({report.year})
            </CardDescription>
            <CardTitle className="font-heading text-2xl">
              {formatPaiseToINR(report.totals.netOperatingCashFlowPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Collected rent minus expenses
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Outstanding Rent (All Open)</CardDescription>
            <CardTitle className="font-heading text-xl text-status-overdue">
              {formatPaiseToINR(report.totals.outstandingRentPaise)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>
              Security Deposits Held (Non-Revenue)
            </CardDescription>
            <CardTitle className="font-heading text-xl">
              {formatPaiseToINR(report.totals.depositsNetHeldPaise)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Current Occupancy Rate</CardDescription>
            <CardTitle className="font-heading text-xl">
              {report.occupancy.occupancyPercent}% ({report.occupancy.occupiedRooms}
              /{report.occupancy.totalActiveRooms} rooms)
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {/* Chart */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            Collected Rent vs. Expenses ({report.year})
          </CardTitle>
          <CardDescription>
            Cash-basis monthly comparison in INR (excludes refundable deposits).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CashFlowChart data={chartData} />
        </CardContent>
      </Card>

      {/* Monthly Table */}
      <Card className="bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Month</TableHead>
              <TableHead>Invoiced</TableHead>
              <TableHead>Add&apos;l Charges</TableHead>
              <TableHead>Collected Cash</TableHead>
              <TableHead>Expenses</TableHead>
              <TableHead>Net Cash Flow</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {report.rows.map((row) => (
              <TableRow key={row.month}>
                <TableCell className="font-medium">{row.label}</TableCell>
                <TableCell>
                  {formatPaiseToINR(row.expectedInvoicedPaise)}
                </TableCell>
                <TableCell>
                  {formatPaiseToINR(row.additionalChargesPaise)}
                </TableCell>
                <TableCell className="font-medium text-status-available">
                  {formatPaiseToINR(row.collectedCashPaise)}
                </TableCell>
                <TableCell className="text-status-overdue">
                  {formatPaiseToINR(row.expensesPaise)}
                </TableCell>
                <TableCell className="font-semibold">
                  {formatPaiseToINR(row.netOperatingCashFlowPaise)}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>
    </div>
  );
}
