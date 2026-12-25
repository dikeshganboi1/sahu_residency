import { getAdminMaintenanceRecords } from "@/modules/maintenance/admin-queries";
import { AdminMaintenanceManager } from "@/modules/maintenance/components/admin-maintenance-manager";
import { getAdminRooms } from "@/modules/rooms/admin-queries";

export default async function AdminMaintenancePage() {
  const [records, rooms] = await Promise.all([
    getAdminMaintenanceRecords(),
    getAdminRooms(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Maintenance
        </h1>
        <p className="text-sm text-muted-foreground">
          Log, prioritize, and track room and common-area maintenance costs.
        </p>
      </div>

      <AdminMaintenanceManager records={records} rooms={rooms} />
    </div>
  );
}
