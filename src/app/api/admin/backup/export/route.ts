import { NextResponse } from "next/server";
import { recordAuditLog } from "@/lib/audit";
import { getAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import {
  AdminUserModel,
  AuditLogModel,
  DepositTransactionModel,
  ExpenseModel,
  FaqModel,
  InquiryModel,
  MaintenanceRecordModel,
  PaymentModel,
  PropertyVisitModel,
  RentInvoiceModel,
  RoomModel,
  SettingsModel,
  TenancyModel,
  TenantModel,
} from "@/lib/db/models";

export async function GET() {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  await connectToDatabase();

  const [
    adminUsers,
    settings,
    rooms,
    tenants,
    tenancies,
    rentInvoices,
    payments,
    depositTransactions,
    expenses,
    inquiries,
    propertyVisits,
    maintenanceRecords,
    faqs,
    auditLogs,
  ] = await Promise.all([
    AdminUserModel.find().select("-passwordHash").lean(),
    SettingsModel.find().lean(),
    RoomModel.find().lean(),
    TenantModel.find().lean(),
    TenancyModel.find().lean(),
    RentInvoiceModel.find().lean(),
    PaymentModel.find().lean(),
    DepositTransactionModel.find().lean(),
    ExpenseModel.find().lean(),
    InquiryModel.find().lean(),
    PropertyVisitModel.find().lean(),
    MaintenanceRecordModel.find().lean(),
    FaqModel.find().lean(),
    AuditLogModel.find().lean(),
  ]);

  const exportedAt = new Date().toISOString();
  const payload = {
    meta: {
      exportedAt,
      exportedBy: session.email,
      schemaVersion: 1,
    },
    collections: {
      adminUsers,
      settings,
      rooms,
      tenants,
      tenancies,
      rentInvoices,
      payments,
      depositTransactions,
      expenses,
      inquiries,
      propertyVisits,
      maintenanceRecords,
      faqs,
      auditLogs,
    },
  };

  await recordAuditLog({
    actorId: session.sub,
    action: "backup.export",
    entityType: "System",
    entityId: "full-backup",
    after: { exportedAt },
  });

  const dateTag = exportedAt.slice(0, 10);

  return new NextResponse(JSON.stringify(payload, null, 2), {
    status: 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="sahu-residency-backup-${dateTag}.json"`,
      "Cache-Control": "no-store",
    },
  });
}
