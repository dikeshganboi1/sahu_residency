import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { AuditLogModel } from "@/lib/db/models";
import {
  AdminAuditViewer,
  type AdminAuditLogRow,
} from "@/modules/audit/admin-audit-viewer";

export default async function AdminAuditLogsPage() {
  await requireAdminSession();
  await connectToDatabase();

  const docs = await AuditLogModel.find()
    .sort({ createdAt: -1 })
    .limit(200)
    .lean();

  const logs: AdminAuditLogRow[] = docs.map((d) => ({
    id: String(d._id),
    action: d.action,
    entityType: d.entityType,
    entityId: d.entityId,
    createdAt: d.createdAt.toISOString(),
  }));

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
          Audit Logs
        </h1>
        <p className="text-sm text-muted-foreground">
          Append-only log of owner actions across rooms, tenancies, billing,
          and settings.
        </p>
      </div>

      <AdminAuditViewer logs={logs} />
    </div>
  );
}
