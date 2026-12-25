import Link from "next/link";
import { Plus } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/cn";
import { getAdminRooms } from "@/modules/rooms/admin-queries";
import { AdminRoomTable } from "@/modules/rooms/components/admin-room-table";

export default async function AdminRoomsPage() {
  const rooms = await getAdminRooms();

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Rooms Management
          </h1>
          <p className="text-sm text-muted-foreground">
            Create, edit, publish, and manage room availability and photos.
          </p>
        </div>
        <Link
          href="/admin/rooms/new"
          className={cn(
            buttonVariants({ size: "default" }),
            "bg-accent text-accent-foreground hover:bg-accent/90"
          )}
        >
          <Plus className="h-4 w-4" />
          Add Room
        </Link>
      </div>

      <AdminRoomTable rooms={rooms} />
    </div>
  );
}
