import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { AdminRoomForm } from "@/modules/rooms/components/admin-room-form";

export default function NewAdminRoomPage() {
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
      <AdminRoomForm />
    </div>
  );
}
