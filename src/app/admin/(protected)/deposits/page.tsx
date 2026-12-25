import { getTenancyDepositLedgers } from "@/modules/deposits/admin-queries";
import { AdminDepositsManager } from "@/modules/deposits/components/admin-deposits-manager";

export default async function AdminDepositsPage() {
  const ledgers = await getTenancyDepositLedgers();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Security Deposits
        </h1>
        <p className="text-sm text-muted-foreground">
          Track security deposit collections, deductions, and refunds per
          tenancy—kept strictly separate from rental income.
        </p>
      </div>

      <AdminDepositsManager ledgers={ledgers} />
    </div>
  );
}
