import { requireAdminSession } from "@/lib/auth/session";
import { getCurrentIstBillingMonth } from "@/lib/date-ist";
import { connectToDatabase } from "@/lib/db/connect";
import {
  PaymentModel,
  RentInvoiceModel,
  RoomModel,
  TenantModel,
} from "@/lib/db/models";
import type {
  AdminPayment,
  AdminRentInvoice,
  BillingOverviewStats,
} from "./types";

export async function getAdminInvoices(): Promise<AdminRentInvoice[]> {
  await requireAdminSession();
  await connectToDatabase();

  const docs = await RentInvoiceModel.find()
    .sort({ billingMonth: -1, createdAt: -1 })
    .lean();

  const roomIds = Array.from(new Set(docs.map((d) => String(d.roomId))));
  const tenantIds = Array.from(new Set(docs.map((d) => String(d.tenantId))));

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

  return docs.map((doc) => {
    const room = roomMap.get(String(doc.roomId));
    const tenant = tenantMap.get(String(doc.tenantId));
    return {
      id: String(doc._id),
      tenancyId: String(doc.tenancyId),
      roomId: String(doc.roomId),
      roomNumber: room?.roomNumber ?? "—",
      roomTitle: room?.title ?? "Room",
      tenantId: String(doc.tenantId),
      tenantName: tenant?.fullName ?? "Tenant",
      tenantPhone: tenant?.phone ?? "",
      billingMonth: doc.billingMonth,
      dueDate: doc.dueDate.toISOString(),
      lineItems: (doc.lineItems ?? []).map((item) => ({
        label: item.label,
        type: item.type,
        amountPaise: item.amountPaise,
      })),
      totalPaise: doc.totalPaise,
      paidPaise: doc.paidPaise,
      balancePaise: Math.max(0, doc.totalPaise - doc.paidPaise),
      status: doc.status,
      createdAt: doc.createdAt.toISOString(),
    };
  });
}

export async function getAdminPayments(): Promise<AdminPayment[]> {
  await requireAdminSession();
  await connectToDatabase();

  const docs = await PaymentModel.find()
    .sort({ paidAt: -1, createdAt: -1 })
    .lean();

  const roomIds = Array.from(new Set(docs.map((d) => String(d.roomId))));
  const tenantIds = Array.from(new Set(docs.map((d) => String(d.tenantId))));
  const invoiceIds = Array.from(
    new Set(
      docs.flatMap((d) =>
        (d.allocations ?? []).map((a) => String(a.invoiceId))
      )
    )
  );

  const [rooms, tenants, invoices] = await Promise.all([
    RoomModel.find({ _id: { $in: roomIds } })
      .select("roomNumber title")
      .lean(),
    TenantModel.find({ _id: { $in: tenantIds } })
      .select("fullName phone")
      .lean(),
    RentInvoiceModel.find({ _id: { $in: invoiceIds } })
      .select("billingMonth")
      .lean(),
  ]);

  const roomMap = new Map(rooms.map((r) => [String(r._id), r]));
  const tenantMap = new Map(tenants.map((t) => [String(t._id), t]));
  const invoiceMap = new Map(invoices.map((i) => [String(i._id), i]));

  return docs.map((doc) => {
    const room = roomMap.get(String(doc.roomId));
    const tenant = tenantMap.get(String(doc.tenantId));
    return {
      id: String(doc._id),
      tenancyId: String(doc.tenancyId),
      tenantId: String(doc.tenantId),
      tenantName: tenant?.fullName ?? "Tenant",
      tenantPhone: tenant?.phone ?? "",
      roomId: String(doc.roomId),
      roomNumber: room?.roomNumber ?? "—",
      roomTitle: room?.title ?? "Room",
      amountPaise: doc.amountPaise,
      method: doc.method,
      reference: doc.reference ?? null,
      paidAt: doc.paidAt.toISOString(),
      receiptNumber: doc.receiptNumber,
      allocations: (doc.allocations ?? []).map((a) => ({
        invoiceId: String(a.invoiceId),
        billingMonth: invoiceMap.get(String(a.invoiceId))?.billingMonth ?? "—",
        allocatedPaise: a.allocatedPaise,
      })),
      notes: doc.notes ?? null,
      isVoided: Boolean(doc.isVoided),
      createdAt: doc.createdAt.toISOString(),
    };
  });
}

export async function getBillingOverviewStats(): Promise<BillingOverviewStats> {
  await requireAdminSession();
  await connectToDatabase();

  const currentMonth = getCurrentIstBillingMonth();
  const [monthInvoices, openInvoices] = await Promise.all([
    RentInvoiceModel.find({
      billingMonth: currentMonth,
      status: { $ne: "void" },
    })
      .select("totalPaise paidPaise")
      .lean(),
    RentInvoiceModel.find({
      status: { $in: ["unpaid", "partial"] },
    })
      .select("totalPaise paidPaise")
      .lean(),
  ]);

  let expectedMonthlyRentPaise = 0;
  let collectedMonthlyRentPaise = 0;
  for (const inv of monthInvoices) {
    expectedMonthlyRentPaise += Math.trunc(inv.totalPaise);
    collectedMonthlyRentPaise += Math.trunc(inv.paidPaise);
  }

  let outstandingRentPaise = 0;
  for (const inv of openInvoices) {
    outstandingRentPaise += Math.max(
      0,
      Math.trunc(inv.totalPaise) - Math.trunc(inv.paidPaise)
    );
  }

  return {
    currentMonth,
    expectedMonthlyRentPaise,
    collectedMonthlyRentPaise,
    outstandingRentPaise,
  };
}
