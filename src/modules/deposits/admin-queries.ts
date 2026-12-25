import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import {
  DepositTransactionModel,
  RoomModel,
  TenancyModel,
  TenantModel,
} from "@/lib/db/models";
import type {
  AdminDepositTransaction,
  DepositOverviewStats,
  TenancyDepositSummary,
} from "./types";

export async function getTenancyDepositLedgers(): Promise<
  TenancyDepositSummary[]
> {
  await requireAdminSession();
  await connectToDatabase();

  const [tenancies, transactions] = await Promise.all([
    TenancyModel.find().sort({ status: 1, startDate: -1 }).lean(),
    DepositTransactionModel.find().sort({ date: -1, createdAt: -1 }).lean(),
  ]);

  const roomIds = Array.from(new Set(tenancies.map((t) => String(t.roomId))));
  const tenantIds = Array.from(
    new Set(tenancies.map((t) => String(t.tenantId)))
  );

  const [rooms, tenants] = await Promise.all([
    RoomModel.find({ _id: { $in: roomIds } })
      .select("roomNumber title")
      .lean(),
    TenantModel.find({ _id: { $in: tenantIds } })
      .select("fullName phone")
      .lean(),
  ]);

  const roomMap = new Map(rooms.map((r) => [String(r._id), r]));
  const tenantMap = new Map(tenants.map((t) => [String(t._id), t]));

  const txByTenancy = new Map<string, AdminDepositTransaction[]>();
  for (const tx of transactions) {
    const key = String(tx.tenancyId);
    const list = txByTenancy.get(key) ?? [];
    list.push({
      id: String(tx._id),
      tenancyId: key,
      tenantId: String(tx.tenantId),
      type: tx.type,
      amountPaise: tx.amountPaise,
      reason: tx.reason,
      date: tx.date.toISOString(),
      method: tx.method,
      notes: tx.notes ?? null,
    });
    txByTenancy.set(key, list);
  }

  return tenancies.map((t) => {
    const key = String(t._id);
    const txs = txByTenancy.get(key) ?? [];
    let totalCollectedPaise = 0;
    let totalDeductionsPaise = 0;
    let totalRefundedPaise = 0;

    for (const tx of txs) {
      if (tx.type === "collection") totalCollectedPaise += Math.trunc(tx.amountPaise);
      if (tx.type === "deduction") totalDeductionsPaise += Math.trunc(tx.amountPaise);
      if (tx.type === "refund") totalRefundedPaise += Math.trunc(tx.amountPaise);
    }

    const netHeldPaise =
      totalCollectedPaise - totalDeductionsPaise - totalRefundedPaise;
    const room = roomMap.get(String(t.roomId));
    const tenant = tenantMap.get(String(t.tenantId));

    return {
      tenancyId: key,
      roomNumber: room?.roomNumber ?? "—",
      roomTitle: room?.title ?? "Room",
      tenantId: String(t.tenantId),
      tenantName: tenant?.fullName ?? "Tenant",
      tenantPhone: tenant?.phone ?? "",
      tenancyStatus: t.status,
      agreedDepositPaise: t.agreedDepositPaise,
      totalCollectedPaise,
      totalDeductionsPaise,
      totalRefundedPaise,
      netHeldPaise,
      transactions: txs,
    };
  });
}

export async function getDepositOverviewStats(): Promise<DepositOverviewStats> {
  await requireAdminSession();
  await connectToDatabase();

  const transactions = await DepositTransactionModel.find()
    .select("type amountPaise")
    .lean();

  let totalNetHeldPaise = 0;
  for (const tx of transactions) {
    if (tx.type === "collection") {
      totalNetHeldPaise += Math.trunc(tx.amountPaise);
    } else {
      totalNetHeldPaise -= Math.trunc(tx.amountPaise);
    }
  }

  return { totalNetHeldPaise: Math.max(0, totalNetHeldPaise) };
}
