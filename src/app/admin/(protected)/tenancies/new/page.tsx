import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getAdminRooms } from "@/modules/rooms/admin-queries";
import { getAdminSettings } from "@/modules/settings/admin-queries";
import { AdminTenancyForm } from "@/modules/tenancies/components/admin-tenancy-form";
import { getAdminTenants } from "@/modules/tenants/admin-queries";

export default async function NewAdminTenancyPage() {
  const [rooms, tenants, settings] = await Promise.all([
    getAdminRooms(),
    getAdminTenants(),
    getAdminSettings(),
  ]);

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/admin/tenancies"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Tenancies
        </Link>
      </div>

      <AdminTenancyForm
        rooms={rooms}
        tenants={tenants}
        defaultRentDueDay={settings.billingDefaults.defaultRentDueDay}
      />
    </div>
  );
}
