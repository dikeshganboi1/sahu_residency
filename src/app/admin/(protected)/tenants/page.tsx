import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getAdminTenants } from "@/modules/tenants/admin-queries";
import { AdminTenantTable } from "@/modules/tenants/components/admin-tenant-table";

export default async function AdminTenantsPage() {
  const tenants = await getAdminTenants();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Tenants
          </h1>
          <p className="text-sm text-muted-foreground">
            Manage tenant records, private ID documents, and room assignments.
          </p>
        </div>
        <Link
          href="/admin/tenants/new"
          className={cn(
            buttonVariants({ size: "default" }),
            "bg-accent text-accent-foreground hover:bg-accent/90"
          )}
        >
          <Plus className="h-4 w-4" />
          Add Tenant
        </Link>
      </div>

      <AdminTenantTable tenants={tenants} />
    </div>
  );
}
