"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { InquiryModel, RoomModel } from "@/lib/db/models";

const updateInquirySchema = z.object({
  status: z.enum([
    "new",
    "contacted",
    "visit_scheduled",
    "interested",
    "converted",
    "closed",
  ]),
  notes: z.string().trim().nullable().optional(),
  roomId: z.string().nullable().optional(),
});

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function updateInquiryAction(
  inquiryId: string,
  payload: z.input<typeof updateInquirySchema>
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(inquiryId)) {
    return { ok: false, error: "Invalid inquiry ID." };
  }

  const parsed = updateInquirySchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid inquiry update.",
    };
  }

  await connectToDatabase();
  const inquiry = await InquiryModel.findById(inquiryId);
  if (!inquiry) return { ok: false, error: "Inquiry not found." };

  const before = {
    status: inquiry.status,
    roomId: inquiry.roomId ? String(inquiry.roomId) : null,
  };

  inquiry.status = parsed.data.status;
  inquiry.notes = parsed.data.notes || null;

  if (parsed.data.roomId) {
    if (!Types.ObjectId.isValid(parsed.data.roomId)) {
      return { ok: false, error: "Invalid room selection." };
    }
    const room = await RoomModel.findById(parsed.data.roomId)
      .select("_id slug")
      .lean();
    inquiry.roomId = room?._id ?? null;
    inquiry.roomSlug = room?.slug ?? inquiry.roomSlug;
  } else {
    inquiry.roomId = null;
  }

  await inquiry.save();

  await recordAuditLog({
    actorId: admin.sub,
    action: "inquiry.update",
    entityType: "Inquiry",
    entityId: inquiryId,
    before,
    after: {
      status: inquiry.status,
      roomId: inquiry.roomId ? String(inquiry.roomId) : null,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/inquiries");
  return { ok: true };
}
