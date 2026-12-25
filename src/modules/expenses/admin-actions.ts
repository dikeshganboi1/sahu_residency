"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { ExpenseModel } from "@/lib/db/models";
import {
  deletePrivateDocument,
  uploadPrivateDocument,
} from "@/lib/media/private-storage";

const expenseSchema = z.object({
  amountRupees: z.coerce.number().finite().positive("Amount must be positive."),
  category: z.string().trim().min(1, "Category is required."),
  date: z.string().min(1, "Date is required."),
  method: z.string().trim().min(1, "Payment method is required."),
  roomId: z.string().nullable().optional(),
  description: z.string().trim().min(2, "Description is required."),
});

export interface ActionResult {
  ok: boolean;
  error?: string;
}

function revalidateExpensePaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/expenses");
  revalidatePath("/admin/reports");
}

export async function createExpenseAction(
  formData: FormData
): Promise<ActionResult> {
  const admin = await requireAdminSession();

  const parsed = expenseSchema.safeParse({
    amountRupees: formData.get("amountRupees"),
    category: formData.get("category"),
    date: formData.get("date"),
    method: formData.get("method"),
    roomId: formData.get("roomId") || null,
    description: formData.get("description"),
  });

  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid expense details.",
    };
  }

  const d = parsed.data;
  const amountPaise = Math.round(d.amountRupees * 100);
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return { ok: false, error: "Amount must be a positive integer in paise." };
  }

  let attachmentKey: string | null = null;
  const file = formData.get("file");
  if (file instanceof File && file.size > 0) {
    try {
      const uploaded = await uploadPrivateDocument(file, "agreements");
      attachmentKey = uploaded.storageKey;
    } catch (error) {
      return {
        ok: false,
        error:
          error instanceof Error
            ? error.message
            : "Failed to upload receipt attachment.",
      };
    }
  }

  await connectToDatabase();
  const created = await ExpenseModel.create({
    amountPaise,
    category: d.category,
    date: new Date(d.date),
    method: d.method,
    roomId:
      d.roomId && Types.ObjectId.isValid(d.roomId)
        ? new Types.ObjectId(d.roomId)
        : null,
    description: d.description,
    attachmentKey,
  });

  await recordAuditLog({
    actorId: admin.sub,
    action: "expense.create",
    entityType: "Expense",
    entityId: String(created._id),
    after: {
      amountPaise,
      category: d.category,
      description: d.description,
    },
  });

  revalidateExpensePaths();
  return { ok: true };
}

export async function updateExpenseAction(
  expenseId: string,
  payload: z.input<typeof expenseSchema>
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(expenseId)) {
    return { ok: false, error: "Invalid expense ID." };
  }

  const parsed = expenseSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid expense details.",
    };
  }

  const d = parsed.data;
  const amountPaise = Math.round(d.amountRupees * 100);
  if (!Number.isInteger(amountPaise) || amountPaise <= 0) {
    return { ok: false, error: "Amount must be a positive integer in paise." };
  }

  await connectToDatabase();
  const expense = await ExpenseModel.findById(expenseId);
  if (!expense) return { ok: false, error: "Expense not found." };

  const before = { amountPaise: expense.amountPaise, category: expense.category };
  expense.amountPaise = amountPaise;
  expense.category = d.category;
  expense.date = new Date(d.date);
  expense.method = d.method;
  expense.roomId =
    d.roomId && Types.ObjectId.isValid(d.roomId)
      ? new Types.ObjectId(d.roomId)
      : null;
  expense.description = d.description;
  await expense.save();

  await recordAuditLog({
    actorId: admin.sub,
    action: "expense.update",
    entityType: "Expense",
    entityId: expenseId,
    before,
    after: { amountPaise, category: d.category },
  });

  revalidateExpensePaths();
  return { ok: true };
}

export async function deleteExpenseAction(
  expenseId: string
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(expenseId)) {
    return { ok: false, error: "Invalid expense ID." };
  }

  await connectToDatabase();
  const deleted = await ExpenseModel.findByIdAndDelete(expenseId);
  if (!deleted) return { ok: false, error: "Expense not found." };

  if (deleted.attachmentKey) {
    try {
      await deletePrivateDocument(deleted.attachmentKey);
    } catch {
      // Ignore storage cleanup error if storage is unconfigured
    }
  }

  await recordAuditLog({
    actorId: admin.sub,
    action: "expense.delete",
    entityType: "Expense",
    entityId: expenseId,
    before: {
      amountPaise: deleted.amountPaise,
      category: deleted.category,
      description: deleted.description,
    },
  });

  revalidateExpensePaths();
  return { ok: true };
}
