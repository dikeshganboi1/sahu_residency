import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getAdminTenancies } from "@/modules/tenancies/admin-queries";
import { AdminTenancyTable } from "@/modules/tenancies/components/admin-tenancy-table";

export default async function AdminTenanciesPage() {
  const tenancies = await getAdminTenancies();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Tenancies
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage move-ins, renewals, move-outs, and signed agreements.
          </p>
        </div>
        <Link
          href="/admin/tenancies/new"
          className={cn(
            buttonVariants({ size: "default" }),
            "bg-accent text-accent-foreground hover:bg-accent/90"
          )}
        >
          <Plus className="h-4 w-4" />
          New Tenancy
        </Link>
      </div>

      <AdminTenancyTable tenancies={tenancies} />
    </div>
  );
}
