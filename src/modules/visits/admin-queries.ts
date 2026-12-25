import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { PropertyVisitModel, RoomModel } from "@/lib/db/models";

export type VisitStatus =
  | "requested"
  | "confirmed"
  | "rescheduled"
  | "completed"
  | "cancelled";

export interface AdminPropertyVisit {
  id: string;
  name: string;
  phone: string;
  preferredDate: string;
  preferredTimeSlot: string;
  roomSlug: string | null;
  roomId: string | null;
  roomNumber: string | null;
  status: VisitStatus;
  notes: string | null;
  createdAt: string;
}

export async function getAdminVisits(): Promise<AdminPropertyVisit[]> {
  await requireAdminSession();
  await connectToDatabase();

  const docs = await PropertyVisitModel.find()
    .sort({ preferredDate: 1, createdAt: -1 })
    .lean();

  const roomIds = Array.from(
    new Set(docs.map((d) => (d.roomId ? String(d.roomId) : null)).filter(Boolean))
  );
  const rooms = await RoomModel.find({ _id: { $in: roomIds } })
    .select("roomNumber")
    .lean();
  const roomMap = new Map(rooms.map((r) => [String(r._id), r.roomNumber]));

  return docs.map((d) => ({
    id: String(d._id),
    name: d.name,
    phone: d.phone,
    preferredDate: d.preferredDate.toISOString(),
    preferredTimeSlot: d.preferredTimeSlot,
    roomSlug: d.roomSlug ?? null,
    roomId: d.roomId ? String(d.roomId) : null,
    roomNumber: d.roomId ? (roomMap.get(String(d.roomId)) ?? null) : null,
    status: d.status,
    notes: d.notes ?? null,
    createdAt: d.createdAt.toISOString(),
  }));
}
