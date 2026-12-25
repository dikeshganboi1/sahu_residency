import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { ExpenseModel, RoomModel } from "@/lib/db/models";

export interface AdminExpense {
  id: string;
  amountPaise: number;
  category: string;
  date: string;
  method: string;
  roomId: string | null;
  roomNumber: string | null;
  description: string;
  attachmentKey: string | null;
}

export async function getAdminExpenses(): Promise<AdminExpense[]> {
  await requireAdminSession();
  await connectToDatabase();

  const docs = await ExpenseModel.find().sort({ date: -1, createdAt: -1 }).lean();
  const roomIds = Array.from(
    new Set(docs.map((d) => (d.roomId ? String(d.roomId) : null)).filter(Boolean))
  );
  const rooms = await RoomModel.find({ _id: { $in: roomIds } })
    .select("roomNumber")
    .lean();
  const roomMap = new Map(rooms.map((r) => [String(r._id), r.roomNumber]));

  return docs.map((d) => ({
    id: String(d._id),
    amountPaise: d.amountPaise,
    category: d.category,
    date: d.date.toISOString(),
    method: d.method,
    roomId: d.roomId ? String(d.roomId) : null,
    roomNumber: d.roomId ? (roomMap.get(String(d.roomId)) ?? null) : null,
    description: d.description,
    attachmentKey: d.attachmentKey ?? null,
  }));
}
