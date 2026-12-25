"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { MaintenanceRecordModel } from "@/lib/db/models";

const maintenanceSchema = z.object({
  roomId: z.string().nullable().optional(),
  title: z.string().trim().min(2, "Title is required."),
  description: z.string().trim().min(2, "Description is required."),
  priority: z.enum(["low", "medium", "high", "urgent"]),
  status: z.enum(["open", "in_progress", "completed", "cancelled"]),
  costRupees: z
    .union([z.coerce.number().finite().min(0), z.literal(""), z.null()])
    .optional(),
  completedAt: z.string().nullable().optional(),
});

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function createMaintenanceAction(
  payload: z.input<typeof maintenanceSchema>
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  const parsed = maintenanceSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid maintenance record.",
    };
  }

  const d = parsed.data;
  const costPaise =
    d.costRupees === undefined || d.costRupees === null || d.costRupees === ""
      ? null
      : Math.round(Number(d.costRupees) * 100);

  await connectToDatabase();
  const created = await MaintenanceRecordModel.create({
    roomId:
      d.roomId && Types.ObjectId.isValid(d.roomId)
        ? new Types.ObjectId(d.roomId)
        : null,
    title: d.title,
    description: d.description,
    priority: d.priority,
    status: d.status,
    costPaise,
    completedAt:
      d.completedAt
        ? new Date(d.completedAt)
        : d.status === "completed"
          ? new Date()
          : null,
  });

  await recordAuditLog({
    actorId: admin.sub,
    action: "maintenance.create",
    entityType: "MaintenanceRecord",
    entityId: String(created._id),
    after: { title: d.title, priority: d.priority, status: d.status },
  });

  revalidatePath("/admin/maintenance");
  return { ok: true };
}

export async function updateMaintenanceAction(
  id: string,
  payload: z.input<typeof maintenanceSchema>
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(id)) {
    return { ok: false, error: "Invalid maintenance ID." };
  }

  const parsed = maintenanceSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid maintenance record.",
    };
  }

  const d = parsed.data;
  const costPaise =
    d.costRupees === undefined || d.costRupees === null || d.costRupees === ""
      ? null
      : Math.round(Number(d.costRupees) * 100);

  await connectToDatabase();
  const record = await MaintenanceRecordModel.findById(id);
  if (!record) return { ok: false, error: "Maintenance record not found." };

  const before = { status: record.status, priority: record.priority };
  record.roomId =
    d.roomId && Types.ObjectId.isValid(d.roomId)
      ? new Types.ObjectId(d.roomId)
      : null;
  record.title = d.title;
  record.description = d.description;
  record.priority = d.priority;
  record.status = d.status;
  record.costPaise = costPaise;
  record.completedAt =
    d.completedAt
      ? new Date(d.completedAt)
      : d.status === "completed" && !record.completedAt
        ? new Date()
        : record.completedAt;

  await record.save();

  await recordAuditLog({
    actorId: admin.sub,
    action: "maintenance.update",
    entityType: "MaintenanceRecord",
    entityId: id,
    before,
    after: { status: record.status, priority: record.priority, costPaise },
  });

  revalidatePath("/admin/maintenance");
  return { ok: true };
}
