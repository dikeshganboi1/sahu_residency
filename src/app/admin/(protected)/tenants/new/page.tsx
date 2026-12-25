import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminTenantForm } from "@/modules/tenants/components/admin-tenant-form";

export default function NewAdminTenantPage() {
  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/admin/tenants"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tenants
        </Link>
      </div>
      <AdminTenantForm />
    </div>
  );
}
