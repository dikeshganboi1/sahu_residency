import { getAdminVisits } from "@/modules/visits/admin-queries";
import { AdminVisitsManager } from "@/modules/visits/components/admin-visits-manager";

export default async function AdminVisitsPage() {
  const visits = await getAdminVisits();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Property Visits
        </h1>
        <p className="text-sm text-muted-foreground">
          Confirm, reschedule, complete, or cancel in-person visit requests.
        </p>
      </div>

      <AdminVisitsManager visits={visits} />
    </div>
  );
}
