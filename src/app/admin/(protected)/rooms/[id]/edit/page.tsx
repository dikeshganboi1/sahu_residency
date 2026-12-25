import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAdminRoomById } from "@/modules/rooms/admin-queries";
import { AdminRoomForm } from "@/modules/rooms/components/admin-room-form";

export default async function EditAdminRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const room = await getAdminRoomById(id);

  if (!room) {
    notFound();
  }

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <Link
          href="/admin/rooms"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Rooms
        </Link>
      </div>
      <AdminRoomForm room={room} />
    </div>
  );
}
