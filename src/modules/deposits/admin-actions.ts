"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { DepositTransactionModel, TenancyModel } from "@/lib/db/models";

const depositTxSchema = z.object({
  tenancyId: z.string().min(1, "Tenancy is required."),
  type: z.enum(["collection", "refund", "deduction"]),
  amountRupees: z.coerce
    .number()
    .finite()
    .positive("Amount must be greater than zero."),
  reason: z.string().trim().min(2, "Reason is required."),
  date: z.string().min(1, "Transaction date is required."),
  method: z.string().trim().min(1, "Method is required."),
  notes: z.string().trim().nullable().optional(),
});

export interface ActionResult {
  ok: boolean;
  error?: string;
}

export async function recordDepositTransactionAction(
  payload: z.input<typeof depositTxSchema>
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  const parsed = depositTxSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid deposit transaction.",
    };
  }

  const d = parsed.data;
  if (!Types.ObjectId.isValid(d.tenancyId)) {
    return { ok: false, error: "Invalid tenancy ID." };
  }

  const amountPaise = Math.round(d.amountRupees * 100);
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return { ok: false, error: "Amount must be a positive integer in paise." };
  }

  await connectToDatabase();
  const tenancy = await TenancyModel.findById(d.tenancyId).lean();
  if (!tenancy) {
    return { ok: false, error: "Tenancy not found." };
  }

  if (d.type === "refund" || d.type === "deduction") {
    const existing = await DepositTransactionModel.find({
      tenancyId: tenancy._id,
    })
      .select("type amountPaise")
      .lean();

    let netHeld = 0;
    for (const tx of existing) {
      if (tx.type === "collection") netHeld += tx.amountPaise;
      else netHeld -= tx.amountPaise;
    }

    if (amountPaise > netHeld) {
      return {
        ok: false,
        error: "Refund or deduction cannot exceed the net deposit held.",
      };
    }
  }

  const created = await DepositTransactionModel.create({
    tenancyId: tenancy._id,
    tenantId: tenancy.tenantId,
    type: d.type,
    amountPaise,
    reason: d.reason,
    date: new Date(d.date),
    method: d.method,
    notes: d.notes || null,
  });

  await recordAuditLog({
    actorId: admin.sub,
    action: `deposit.${d.type}`,
    entityType: "DepositTransaction",
    entityId: String(created._id),
    after: {
      tenancyId: d.tenancyId,
      type: d.type,
      amountPaise,
      reason: d.reason,
    },
  });

  revalidatePath("/admin");
  revalidatePath("/admin/deposits");
  return { ok: true };
}
