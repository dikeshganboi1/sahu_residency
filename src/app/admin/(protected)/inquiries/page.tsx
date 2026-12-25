import { getAdminInquiries } from "@/modules/inquiries/admin-queries";
import { AdminInquiriesManager } from "@/modules/inquiries/components/admin-inquiries-manager";
import { getAdminRooms } from "@/modules/rooms/admin-queries";

export default async function AdminInquiriesPage() {
  const [inquiries, rooms] = await Promise.all([
    getAdminInquiries(),
    getAdminRooms(),
  ]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Inquiries
        </h1>
        <p className="text-sm text-muted-foreground">
          Review public inquiries, record follow-up notes, and link rooms.
        </p>
      </div>

      <AdminInquiriesManager inquiries={inquiries} rooms={rooms} />
    </div>
  );
}
