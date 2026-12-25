import { Types } from "mongoose";
import { AuditLogModel } from "@/lib/db/models";

export interface RecordAuditLogInput {
  actorId: string | null;
  action: string;
  entityType: string;
  entityId: string;
  before?: Record<string, unknown> | null;
  after?: Record<string, unknown> | null;
}

export async function recordAuditLog({
  actorId,
  action,
  entityType,
  entityId,
  before = null,
  after = null,
}: RecordAuditLogInput): Promise<void> {
  try {
    const actorObjectId =
      actorId && Types.ObjectId.isValid(actorId)
        ? new Types.ObjectId(actorId)
        : null;

    await AuditLogModel.create({
      actorId: actorObjectId,
      action,
      entityType,
      entityId,
      before,
      after,
    });
  } catch (error) {
    console.error("Failed to record audit log:", error);
  }
}
