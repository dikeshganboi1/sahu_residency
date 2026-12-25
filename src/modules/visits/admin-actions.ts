"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { PropertyVisitModel } from "@/lib/db/models";

const updateVisitSchema = z.object({
  status: z.enum([
    "requested",
    "confirmed",
    "rescheduled",
    "completed",
    "cancelled",
  ]),
  preferredDate: z.string().min(1).optional(),
  preferredTimeSlot: z.string().trim().min(1).optional(),
  notes: z.string().trim().nullable().optional(),
});

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function updateVisitAction(
  visitId: string,
  payload: z.input<typeof updateVisitSchema>
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(visitId)) {
    return { ok: false, error: "Invalid visit ID." };
  }

  const parsed = updateVisitSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid visit update.",
    };
  }

  await connectToDatabase();
  const visit = await PropertyVisitModel.findById(visitId);
  if (!visit) return { ok: false, error: "Visit request not found." };

  const before = {
    status: visit.status,
    preferredDate: visit.preferredDate,
    preferredTimeSlot: visit.preferredTimeSlot,
  };

  visit.status = parsed.data.status;
  if (parsed.data.preferredDate) {
    visit.preferredDate = new Date(parsed.data.preferredDate);
  }
  if (parsed.data.preferredTimeSlot) {
    visit.preferredTimeSlot = parsed.data.preferredTimeSlot;
  }
  if (parsed.data.notes !== undefined) {
    visit.notes = parsed.data.notes || null;
  }

  await visit.save();

  await recordAuditLog({
    actorId: admin.sub,
    action: "visit.update",
    entityType: "PropertyVisit",
    entityId: visitId,
    before,
    after: {
      status: visit.status,
      preferredDate: visit.preferredDate,
      preferredTimeSlot: visit.preferredTimeSlot,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/visits");
  return { ok: true };
}
