import { getCurrentIstBillingMonth } from "@/lib/date-ist";
import {
  getAdminInvoices,
  getAdminPayments,
} from "@/modules/billing/admin-queries";
import { AdminBillingManager } from "@/modules/billing/components/admin-billing-manager";
import { getAdminTenancies } from "@/modules/tenancies/admin-queries";

export default async function AdminBillingPage() {
  const [invoices, payments, tenancies] = await Promise.all([
    getAdminInvoices(),
    getAdminPayments(),
    getAdminTenancies(),
  ]);

  const activeTenancies = tenancies.filter((t) => t.status === "active");
  const defaultMonth = getCurrentIstBillingMonth();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Rent Invoices &amp; Offline Payments
        </h1>
        <p className="text-sm text-muted-foreground">
          Generate monthly rent invoices, add utility charges, record offline
          payments, and issue PDF rent receipts.
        </p>
      </div>

      <AdminBillingManager
        invoices={invoices}
        payments={payments}
        activeTenancies={activeTenancies}
        defaultMonth={defaultMonth}
      />
    </div>
  );
}
