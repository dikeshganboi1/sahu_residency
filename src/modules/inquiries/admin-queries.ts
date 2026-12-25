import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { InquiryModel, RoomModel } from "@/lib/db/models";

export type InquiryStatus =
  | "new"
  | "contacted"
  | "visit_scheduled"
  | "interested"
  | "converted"
  | "closed";

export interface AdminInquiry {
  id: string;
  name: string;
  phone: string;
  email: string | null;
  message: string;
  roomSlug: string | null;
  roomId: string | null;
  roomNumber: string | null;
  status: InquiryStatus;
  notes: string | null;
  createdAt: string;
}

export async function getAdminInquiries(): Promise<AdminInquiry[]> {
  await requireAdminSession();
  await connectToDatabase();

  const docs = await InquiryModel.find().sort({ createdAt: -1 }).lean();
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
    email: d.email ?? null,
    message: d.message,
    roomSlug: d.roomSlug ?? null,
    roomId: d.roomId ? String(d.roomId) : null,
    roomNumber: d.roomId ? (roomMap.get(String(d.roomId)) ?? null) : null,
    status: d.status,
    notes: d.notes ?? null,
    createdAt: d.createdAt.toISOString(),
  }));
}
