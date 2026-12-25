import { Types } from "mongoose";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { RoomModel, TenancyModel, TenantModel } from "@/lib/db/models";
import type { AdminTenant, TenantTenancySummary } from "./types";

export async function getAdminTenants(): Promise<AdminTenant[]> {
  await requireAdminSession();
  await connectToDatabase();

  const [tenants, activeTenancies] = await Promise.all([
    TenantModel.find().sort({ isArchived: 1, fullName: 1 }).lean(),
    TenancyModel.find({ status: "active" })
      .populate<{ roomId: { _id: Types.ObjectId; roomNumber: string; title: string } }>(
        "roomId",
        "roomNumber title"
      )
      .lean(),
  ]);

  const activeByTenant = new Map<
    string,
    { roomId: string; roomNumber: string; roomTitle: string }
  >();

  for (const t of activeTenancies) {
    if (t.roomId && typeof t.roomId === "object" && "roomNumber" in t.roomId) {
      activeByTenant.set(String(t.tenantId), {
        roomId: String(t.roomId._id),
        roomNumber: t.roomId.roomNumber,
        roomTitle: t.roomId.title,
      });
    }
  }

  return tenants.map((doc) => ({
    id: String(doc._id),
    fullName: doc.fullName,
    phone: doc.phone,
    email: doc.email ?? null,
    permanentAddress: doc.permanentAddress ?? null,
    emergencyContact: doc.emergencyContact ?? null,
    documents: (doc.documents ?? []).map((d) => ({
      label: d.label,
      storageKey: d.storageKey,
      uploadedAt: d.uploadedAt.toISOString(),
    })),
    notes: doc.notes ?? null,
    isArchived: Boolean(doc.isArchived),
    activeRoom: activeByTenant.get(String(doc._id)) ?? null,
    tenancies: [],
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  }));
}

export async function getAdminTenantById(
  id: string
): Promise<AdminTenant | null> {
  await requireAdminSession();
  if (!Types.ObjectId.isValid(id)) return null;

  await connectToDatabase();
  const doc = await TenantModel.findById(id).lean();
  if (!doc) return null;

  const tenancyDocs = await TenancyModel.find({ tenantId: doc._id })
    .sort({ startDate: -1 })
    .lean();

  const roomIds = tenancyDocs.map((t) => t.roomId);
  const rooms = await RoomModel.find({ _id: { $in: roomIds } })
    .select("roomNumber title")
    .lean();
  const roomMap = new Map(rooms.map((r) => [String(r._id), r]));

  const tenancies: TenantTenancySummary[] = tenancyDocs.map((t) => {
    const r = roomMap.get(String(t.roomId));
    return {
      id: String(t._id),
      roomNumber: r?.roomNumber ?? "—",
      roomTitle: r?.title ?? "Room",
      status: t.status,
      startDate: t.startDate.toISOString(),
      expectedEndDate: t.expectedEndDate
        ? t.expectedEndDate.toISOString()
        : null,
      actualMoveOutDate: t.actualMoveOutDate
        ? t.actualMoveOutDate.toISOString()
        : null,
      agreedRentPaise: t.agreedRentPaise,
    };
  });

  const activeTenancy = tenancyDocs.find((t) => t.status === "active");
  const activeRoomDoc = activeTenancy
    ? roomMap.get(String(activeTenancy.roomId))
    : undefined;

  return {
    id: String(doc._id),
    fullName: doc.fullName,
    phone: doc.phone,
    email: doc.email ?? null,
    permanentAddress: doc.permanentAddress ?? null,
    emergencyContact: doc.emergencyContact ?? null,
    documents: (doc.documents ?? []).map((d) => ({
      label: d.label,
      storageKey: d.storageKey,
      uploadedAt: d.uploadedAt.toISOString(),
    })),
    notes: doc.notes ?? null,
    isArchived: Boolean(doc.isArchived),
    activeRoom: activeRoomDoc
      ? {
          roomId: String(activeRoomDoc._id),
          roomNumber: activeRoomDoc.roomNumber,
          roomTitle: activeRoomDoc.title,
        }
      : null,
    tenancies,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}
