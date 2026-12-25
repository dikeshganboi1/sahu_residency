import Link from "next/link";
import {
  BedDouble,
  CheckCircle2,
  FileText,
  Settings,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { siteConfig } from "@/config/site";
import { requireAdminSession } from "@/lib/auth/session";
import { formatBillingMonth, getCurrentIstBillingMonth } from "@/lib/date-ist";
import { connectToDatabase } from "@/lib/db/connect";
import {
  ExpenseModel,
  InquiryModel,
  PropertyVisitModel,
} from "@/lib/db/models";
import { formatPaiseToINR } from "@/lib/format";
import { getBillingOverviewStats } from "@/modules/billing/admin-queries";
import { getDepositOverviewStats } from "@/modules/deposits/admin-queries";
import { getSixMonthCashFlowChartData } from "@/modules/reports/admin-queries";
import { CashFlowChart } from "@/modules/reports/components/cash-flow-chart";
import { getAdminRooms } from "@/modules/rooms/admin-queries";
import { getTenancyOverviewStats } from "@/modules/tenancies/admin-queries";

async function getOperationsOverviewStats() {
  await requireAdminSession();
  await connectToDatabase();
  const currentMonth = getCurrentIstBillingMonth();
  const [y, m] = currentMonth.split("-").map(Number);
  const monthStartUtc = new Date(Date.UTC(y, m - 1, 1, 0, 0, 0) - 330 * 60_000);
  const nextMonthStartUtc = new Date(
    Date.UTC(y, m, 1, 0, 0, 0) - 330 * 60_000
  );

  const kolkataTodayStr = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  });
  const [ty, tm, td] = kolkataTodayStr.split("-").map(Number);
  const todayStartUtc = new Date(
    Date.UTC(ty, tm - 1, td, 0, 0, 0) - 330 * 60_000
  );

  const [monthExpenses, newInquiriesCount, upcomingConfirmedVisitsCount] =
    await Promise.all([
      ExpenseModel.find({
        date: { $gte: monthStartUtc, $lt: nextMonthStartUtc },
      })
        .select("amountPaise")
        .lean(),
      InquiryModel.countDocuments({ status: "new" }),
      PropertyVisitModel.countDocuments({
        status: "confirmed",
        preferredDate: { $gte: todayStartUtc },
      }),
    ]);

  let monthlyExpensesPaise = 0;
  for (const exp of monthExpenses) {
    monthlyExpensesPaise += Math.trunc(exp.amountPaise);
  }

  return {
    monthlyExpensesPaise,
    newInquiriesCount,
    upcomingConfirmedVisitsCount,
  };
}

export default async function AdminOverviewPage() {
  const [
    rooms,
    tenancyStats,
    billingStats,
    depositStats,
    opsStats,
    chartData,
  ] = await Promise.all([
    getAdminRooms(),
    getTenancyOverviewStats(),
    getBillingOverviewStats(),
    getDepositOverviewStats(),
    getOperationsOverviewStats(),
    getSixMonthCashFlowChartData(),
  ]);

  const activeRooms = rooms.filter((r) => !r.isArchived);
  const totalRooms = activeRooms.length;
  const availableRooms = activeRooms.filter(
    (r) => r.availabilityStatus === "available"
  ).length;
  const occupiedRooms = activeRooms.filter(
    (r) => r.availabilityStatus === "occupied"
  ).length;
  const maintenanceRooms = activeRooms.filter(
    (r) => r.availabilityStatus === "under_maintenance"
  ).length;

  return (
    <div className="mx-auto max-w-6xl space-y-8">
      <div className="space-y-2">
        <Badge className="bg-status-available text-white hover:bg-status-available/90">
          <CheckCircle2 className="mr-1.5 h-3.5 w-3.5" />
          Authenticated Owner Session
        </Badge>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
          {siteConfig.name} — Dashboard Overview
        </h1>
        <p className="text-sm text-muted-foreground">
          Live property occupancy, monthly rent, expenses, inquiries, and visit
          operations.
        </p>
      </div>

      {/* Live Room Counts */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Total Rooms</CardDescription>
            <CardTitle className="font-heading text-3xl">{totalRooms}</CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Active non-archived units
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Available</CardDescription>
            <CardTitle className="font-heading text-3xl text-status-available">
              {availableRooms}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Ready for monthly tenancy
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Occupied</CardDescription>
            <CardTitle className="font-heading text-3xl">
              {occupiedRooms}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Currently occupied units
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Under Maintenance</CardDescription>
            <CardTitle className="font-heading text-3xl text-status-overdue">
              {maintenanceRooms}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Temporarily unavailable
          </CardContent>
        </Card>
      </div>

      {/* Live Tenancy & Operations Counts */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Active Tenancies</CardDescription>
            <CardTitle className="font-heading text-3xl">
              {tenancyStats.activeTenanciesCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Ongoing monthly tenancies
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Upcoming Vacancies (30d)</CardDescription>
            <CardTitle className="font-heading text-3xl text-status-pending">
              {tenancyStats.upcomingVacanciesCount}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Expected end date within 30 days
          </CardContent>
        </Card>

        <Link href="/admin/inquiries" className="group">
          <Card className="h-full bg-card transition-colors group-hover:border-accent">
            <CardHeader className="pb-2">
              <CardDescription>New Inquiries</CardDescription>
              <CardTitle className="font-heading text-3xl text-accent">
                {opsStats.newInquiriesCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Awaiting owner response
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin/visits" className="group">
          <Card className="h-full bg-card transition-colors group-hover:border-accent">
            <CardHeader className="pb-2">
              <CardDescription>Upcoming Confirmed Visits</CardDescription>
              <CardTitle className="font-heading text-3xl text-status-available">
                {opsStats.upcomingConfirmedVisitsCount}
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs text-muted-foreground">
              Scheduled from today (IST)
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* Live Financial Stats (IST Current Month) */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>
              Expected Rent ({formatBillingMonth(billingStats.currentMonth)})
            </CardDescription>
            <CardTitle className="font-heading text-xl">
              {formatPaiseToINR(billingStats.expectedMonthlyRentPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Non-void invoices
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>
              Collected Rent ({formatBillingMonth(billingStats.currentMonth)})
            </CardDescription>
            <CardTitle className="font-heading text-xl text-status-available">
              {formatPaiseToINR(billingStats.collectedMonthlyRentPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Current month receipts
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>
              Monthly Expenses ({formatBillingMonth(billingStats.currentMonth)})
            </CardDescription>
            <CardTitle className="font-heading text-xl text-status-overdue">
              {formatPaiseToINR(opsStats.monthlyExpensesPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Operating expenses
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Outstanding Rent</CardDescription>
            <CardTitle className="font-heading text-xl text-status-overdue">
              {formatPaiseToINR(billingStats.outstandingRentPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            All open invoices
          </CardContent>
        </Card>

        <Card className="bg-card">
          <CardHeader className="pb-2">
            <CardDescription>Deposits Held</CardDescription>
            <CardTitle className="font-heading text-xl">
              {formatPaiseToINR(depositStats.totalNetHeldPaise)}
            </CardTitle>
          </CardHeader>
          <CardContent className="text-xs text-muted-foreground">
            Separate from revenue
          </CardContent>
        </Card>
      </div>

      {/* 6-Month Cash Flow Chart */}
      <Card className="bg-card">
        <CardHeader>
          <CardTitle className="font-heading text-xl">
            6-Month Collected Rent vs. Expenses
          </CardTitle>
          <CardDescription>
            Cash-basis monthly comparison in INR (Asia/Kolkata).
          </CardDescription>
        </CardHeader>
        <CardContent>
          <CashFlowChart data={chartData} />
        </CardContent>
      </Card>

      {/* Quick Links */}
      <div className="grid gap-6 md:grid-cols-3">
        <Link href="/admin/rooms" className="group">
          <Card className="h-full bg-card transition-colors group-hover:border-accent">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <BedDouble className="h-5 w-5" />
              </div>
              <CardTitle className="font-heading text-lg">
                Rooms &amp; Pricing
              </CardTitle>
              <CardDescription>Manage rooms &amp; photos</CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/admin/content" className="group">
          <Card className="h-full bg-card transition-colors group-hover:border-accent">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <FileText className="h-5 w-5" />
              </div>
              <CardTitle className="font-heading text-lg">
                Website Content &amp; FAQs
              </CardTitle>
              <CardDescription>Gallery, copy &amp; FAQs</CardDescription>
            </CardHeader>
          </Card>
        </Link>

        <Link href="/admin/settings" className="group">
          <Card className="h-full bg-card transition-colors group-hover:border-accent">
            <CardHeader>
              <div className="mb-2 flex h-10 w-10 items-center justify-center rounded-lg bg-secondary text-primary">
                <Settings className="h-5 w-5" />
              </div>
              <CardTitle className="font-heading text-lg">
                Business Settings
              </CardTitle>
              <CardDescription>Contact, map &amp; billing</CardDescription>
            </CardHeader>
          </Card>
        </Link>
      </div>
    </div>
  );
}
