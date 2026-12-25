import { Types } from "mongoose";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { RoomModel, TenancyModel, TenantModel } from "@/lib/db/models";
import type { AdminTenancy, TenancyOverviewStats } from "./types";

function getKolkataDateRangeNext30Days(): { startUtc: Date; endUtc: Date } {
  const now = new Date();
  const kolkataNowStr = now.toLocaleDateString("en-CA", {
    timeZone: "Asia/Kolkata",
  }); // YYYY-MM-DD
  const [y, m, d] = kolkataNowStr.split("-").map(Number);
  // Start of today in IST (UTC+05:30)
  const startUtc = new Date(Date.UTC(y, m - 1, d, 0, 0, 0) - 330 * 60_000);
  const endUtc = new Date(startUtc.getTime() + 30 * 24 * 60 * 60 * 1000);
  return { startUtc, endUtc };
}

export async function getAdminTenancies(): Promise<AdminTenancy[]> {
  await requireAdminSession();
  await connectToDatabase();

  const docs = await TenancyModel.find()
    .sort({ status: 1, startDate: -1 })
    .lean();

  const roomIds = Array.from(new Set(docs.map((d) => String(d.roomId))));
  const tenantIds = Array.from(new Set(docs.map((d) => String(d.tenantId))));

  const [rooms, tenants] = await Promise.all([
    RoomModel.find({ _id: { $in: roomIds } })
      .select("roomNumber title slug")
      .lean(),
    TenantModel.find({ _id: { $in: tenantIds } })
      .select("fullName phone")
      .lean(),
  ]);

  const roomMap = new Map(rooms.map((r) => [String(r._id), r]));
  const tenantMap = new Map(tenants.map((t) => [String(t._id), t]));

  return docs.map((doc) => {
    const room = roomMap.get(String(doc.roomId));
    const tenant = tenantMap.get(String(doc.tenantId));
    return {
      id: String(doc._id),
      roomId: String(doc.roomId),
      roomNumber: room?.roomNumber ?? "—",
      roomTitle: room?.title ?? "Room",
      roomSlug: room?.slug ?? "",
      tenantId: String(doc.tenantId),
      tenantName: tenant?.fullName ?? "Tenant",
      tenantPhone: tenant?.phone ?? "",
      startDate: doc.startDate.toISOString(),
      expectedEndDate: doc.expectedEndDate
        ? doc.expectedEndDate.toISOString()
        : null,
      actualMoveOutDate: doc.actualMoveOutDate
        ? doc.actualMoveOutDate.toISOString()
        : null,
      agreedRentPaise: doc.agreedRentPaise,
      agreedDepositPaise: doc.agreedDepositPaise,
      rentDueDay: doc.rentDueDay,
      status: doc.status,
      agreement: {
        storageKey: doc.agreement?.storageKey ?? null,
        signedAt: doc.agreement?.signedAt
          ? doc.agreement.signedAt.toISOString()
          : null,
        notes: doc.agreement?.notes ?? null,
      },
      createdAt: doc.createdAt.toISOString(),
    };
  });
}

export async function getAdminTenancyById(
  id: string
): Promise<AdminTenancy | null> {
  await requireAdminSession();
  if (!Types.ObjectId.isValid(id)) return null;

  await connectToDatabase();
  const doc = await TenancyModel.findById(id).lean();
  if (!doc) return null;

  const [room, tenant] = await Promise.all([
    RoomModel.findById(doc.roomId).select("roomNumber title slug").lean(),
    TenantModel.findById(doc.tenantId).select("fullName phone").lean(),
  ]);

  return {
    id: String(doc._id),
    roomId: String(doc.roomId),
    roomNumber: room?.roomNumber ?? "—",
    roomTitle: room?.title ?? "Room",
    roomSlug: room?.slug ?? "",
    tenantId: String(doc.tenantId),
    tenantName: tenant?.fullName ?? "Tenant",
    tenantPhone: tenant?.phone ?? "",
    startDate: doc.startDate.toISOString(),
    expectedEndDate: doc.expectedEndDate
      ? doc.expectedEndDate.toISOString()
      : null,
    actualMoveOutDate: doc.actualMoveOutDate
      ? doc.actualMoveOutDate.toISOString()
      : null,
    agreedRentPaise: doc.agreedRentPaise,
    agreedDepositPaise: doc.agreedDepositPaise,
    rentDueDay: doc.rentDueDay,
    status: doc.status,
    agreement: {
      storageKey: doc.agreement?.storageKey ?? null,
      signedAt: doc.agreement?.signedAt
        ? doc.agreement.signedAt.toISOString()
        : null,
      notes: doc.agreement?.notes ?? null,
    },
    createdAt: doc.createdAt.toISOString(),
  };
}

export async function getTenancyOverviewStats(): Promise<TenancyOverviewStats> {
  await requireAdminSession();
  await connectToDatabase();

  const { startUtc, endUtc } = getKolkataDateRangeNext30Days();

  const [activeTenanciesCount, upcomingVacanciesCount] = await Promise.all([
    TenancyModel.countDocuments({ status: "active" }),
    TenancyModel.countDocuments({
      status: "active",
      expectedEndDate: { $gte: startUtc, $lte: endUtc },
    }),
  ]);

  return { activeTenanciesCount, upcomingVacanciesCount };
}
