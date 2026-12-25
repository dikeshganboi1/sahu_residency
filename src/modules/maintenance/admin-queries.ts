import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { MaintenanceRecordModel, RoomModel } from "@/lib/db/models";

export type MaintenancePriority = "low" | "medium" | "high" | "urgent";
export type MaintenanceStatus =
  | "open"
  | "in_progress"
  | "completed"
  | "cancelled";

export interface AdminMaintenanceRecord {
  id: string;
  roomId: string | null;
  roomNumber: string | null;
  title: string;
  description: string;
  priority: MaintenancePriority;
  status: MaintenanceStatus;
  costPaise: number | null;
  completedAt: string | null;
  createdAt: string;
}

export async function getAdminMaintenanceRecords(): Promise<
  AdminMaintenanceRecord[]
> {
  await requireAdminSession();
  await connectToDatabase();

  const docs = await MaintenanceRecordModel.find()
    .sort({ createdAt: -1 })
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
    roomId: d.roomId ? String(d.roomId) : null,
    roomNumber: d.roomId ? (roomMap.get(String(d.roomId)) ?? null) : null,
    title: d.title,
    description: d.description,
    priority: d.priority,
    status: d.status,
    costPaise: d.costPaise ?? null,
    completedAt: d.completedAt ? d.completedAt.toISOString() : null,
    createdAt: d.createdAt.toISOString(),
  }));
}
