"use server";

import { revalidatePath } from "next/cache";
import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { computeDueDateForMonth, getCurrentIstYear } from "@/lib/date-ist";
import { connectToDatabase } from "@/lib/db/connect";
import {
  PaymentModel,
  RentInvoiceModel,
  SettingsModel,
  TenancyModel,
} from "@/lib/db/models";

const billingMonthSchema = z
  .string()
  .regex(/^\d{4}-\d{2}$/, "Billing month must be in YYYY-MM format.");

const lineItemSchema = z.object({
  label: z.string().trim().min(1, "Line item label is required."),
  type: z.enum([
    "base_rent",
    "electricity_fixed",
    "electricity_meter",
    "water",
    "maintenance",
    "adjustment",
  ]),
  amountRupees: z.coerce.number().finite(),
});

const recordPaymentSchema = z.object({
  tenancyId: z.string().min(1, "Tenancy is required."),
  invoiceId: z.string().optional(),
  amountRupees: z.coerce.number().finite().positive("Amount must be positive."),
  method: z.enum(["cash", "upi", "bank_transfer", "cheque", "other"]),
  reference: z.string().trim().nullable().optional(),
  paidAt: z.string().min(1, "Payment date is required."),
  notes: z.string().trim().nullable().optional(),
});

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

function rupeesToSignedPaise(rupees: number): number {
  const paise = Math.round(rupees * 100);
  if (!Number.isInteger(paise)) {
    throw new Error("Currency amount must convert to an integer.");
  }
  return paise;
}

function rupeesToPositivePaise(rupees: number): number {
  const paise = Math.round(rupees * 100);
  if (!Number.isInteger(paise) || paise <= 0) {
    throw new Error("Payment amount must be a positive integer in paise.");
  }
  return paise;
}

function revalidateBillingPaths() {
  revalidatePath("/admin");
  revalidatePath("/admin/billing");
}

export async function generateMonthlyInvoicesAction(
  billingMonth: string,
  tenancyId?: string
): Promise<ActionResult<{ createdCount: number; skippedCount: number }>> {
  const admin = await requireAdminSession();
  const parsedMonth = billingMonthSchema.safeParse(billingMonth);
  if (!parsedMonth.success) {
    return { ok: false, error: parsedMonth.error.issues[0]?.message };
  }

  await connectToDatabase();

  const filter: Record<string, unknown> = { status: "active" };
  if (tenancyId) {
    if (!Types.ObjectId.isValid(tenancyId)) {
      return { ok: false, error: "Invalid tenancy ID." };
    }
    filter._id = new Types.ObjectId(tenancyId);
  }

  const tenancies = await TenancyModel.find(filter).lean();
  let createdCount = 0;
  let skippedCount = 0;

  for (const tenancy of tenancies) {
    const existing = await RentInvoiceModel.findOne({
      tenancyId: tenancy._id,
      billingMonth: parsedMonth.data,
    }).lean();

    if (existing) {
      skippedCount += 1;
      continue;
    }

    const totalPaise = Math.trunc(tenancy.agreedRentPaise);
    const created = await RentInvoiceModel.create({
      tenancyId: tenancy._id,
      roomId: tenancy.roomId,
      tenantId: tenancy.tenantId,
      billingMonth: parsedMonth.data,
      dueDate: computeDueDateForMonth(parsedMonth.data, tenancy.rentDueDay),
      lineItems: [
        {
          label: `Monthly Rent (${parsedMonth.data})`,
          type: "base_rent",
          amountPaise: totalPaise,
        },
      ],
      totalPaise,
      paidPaise: 0,
      status: "unpaid",
    });

    await recordAuditLog({
      actorId: admin.sub,
      action: "invoice.create",
      entityType: "RentInvoice",
      entityId: String(created._id),
      after: {
        tenancyId: String(tenancy._id),
        billingMonth: parsedMonth.data,
        totalPaise,
      },
    });

    createdCount += 1;
  }

  revalidateBillingPaths();
  return { ok: true, data: { createdCount, skippedCount } };
}

export async function updateInvoiceLineItemsAction(
  invoiceId: string,
  items: z.input<typeof lineItemSchema>[]
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(invoiceId)) {
    return { ok: false, error: "Invalid invoice ID." };
  }

  const parsedItems = z.array(lineItemSchema).min(1).safeParse(items);
  if (!parsedItems.success) {
    return {
      ok: false,
      error: parsedItems.error.issues[0]?.message ?? "Invalid line items.",
    };
  }

  await connectToDatabase();
  const invoice = await RentInvoiceModel.findById(invoiceId);
  if (!invoice) return { ok: false, error: "Invoice not found." };
  if (invoice.status === "void" || invoice.status === "paid") {
    return {
      ok: false,
      error: "Cannot edit line items on a paid or voided invoice.",
    };
  }

  const mappedItems = parsedItems.data.map((item) => ({
    label: item.label,
    type: item.type,
    amountPaise: rupeesToSignedPaise(item.amountRupees),
  }));

  const newTotalPaise = mappedItems.reduce(
    (sum, item) => sum + item.amountPaise,
    0
  );

  if (newTotalPaise < 0) {
    return { ok: false, error: "Invoice total cannot be negative." };
  }
  if (newTotalPaise < invoice.paidPaise) {
    return {
      ok: false,
      error:
        "Invoice total cannot be less than the amount already paid on this invoice.",
    };
  }

  const before = { totalPaise: invoice.totalPaise, status: invoice.status };
  invoice.lineItems = mappedItems;
  invoice.totalPaise = newTotalPaise;
  invoice.status =
    invoice.paidPaise >= newTotalPaise
      ? "paid"
      : invoice.paidPaise > 0
        ? "partial"
        : "unpaid";

  await invoice.save();

  await recordAuditLog({
    actorId: admin.sub,
    action: "invoice.update_items",
    entityType: "RentInvoice",
    entityId: invoiceId,
    before,
    after: { totalPaise: invoice.totalPaise, status: invoice.status },
  });

  revalidateBillingPaths();
  return { ok: true };
}

export async function voidInvoiceAction(
  invoiceId: string
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(invoiceId)) {
    return { ok: false, error: "Invalid invoice ID." };
  }

  await connectToDatabase();
  const invoice = await RentInvoiceModel.findById(invoiceId);
  if (!invoice) return { ok: false, error: "Invoice not found." };
  if (invoice.paidPaise > 0) {
    return {
      ok: false,
      error:
        "Cannot void an invoice with recorded payments. Void the payments first.",
    };
  }
  if (invoice.status === "void") {
    return { ok: false, error: "Invoice is already void." };
  }

  const before = { status: invoice.status };
  invoice.status = "void";
  await invoice.save();

  await recordAuditLog({
    actorId: admin.sub,
    action: "invoice.void",
    entityType: "RentInvoice",
    entityId: invoiceId,
    before,
    after: { status: "void" },
  });

  revalidateBillingPaths();
  return { ok: true };
}

export async function recordPaymentAction(
  payload: z.input<typeof recordPaymentSchema>
): Promise<ActionResult<{ paymentId: string; receiptNumber: string }>> {
  const admin = await requireAdminSession();
  const parsed = recordPaymentSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid payment details.",
    };
  }

  const d = parsed.data;
  if (!Types.ObjectId.isValid(d.tenancyId)) {
    return { ok: false, error: "Invalid tenancy ID." };
  }

  await connectToDatabase();
  const dbSession = await mongoose.startSession();
  let paymentId = "";
  let receiptNumber = "";

  try {
    await dbSession.withTransaction(async () => {
      const tenancy = await TenancyModel.findById(d.tenancyId).session(
        dbSession
      );
      if (!tenancy) {
        throw new Error("Tenancy not found.");
      }

      const amountPaise = rupeesToPositivePaise(d.amountRupees);

      const settings = await SettingsModel.findOneAndUpdate(
        { key: "default" },
        { $inc: { receiptSequence: 1 } },
        { new: true, session: dbSession }
      );

      if (!settings) {
        throw new Error(
          "Settings singleton not found. Run seed:admin or configure Settings."
        );
      }

      const seq = settings.receiptSequence;
      const prefix = (settings.billingDefaults?.receiptPrefix || "SR-").replace(
        /-+$/,
        ""
      );
      const istYear = getCurrentIstYear(new Date(d.paidAt));
      receiptNumber = `${prefix}-${istYear}-${String(seq).padStart(4, "0")}`;

      // Gather open invoices for this tenancy (target invoice first if provided, then FIFO)
      const openInvoices = await RentInvoiceModel.find({
        tenancyId: tenancy._id,
        status: { $in: ["unpaid", "partial"] },
      })
        .sort({ billingMonth: 1, createdAt: 1 })
        .session(dbSession);

      if (d.invoiceId && Types.ObjectId.isValid(d.invoiceId)) {
        openInvoices.sort((a, b) => {
          if (String(a._id) === d.invoiceId) return -1;
          if (String(b._id) === d.invoiceId) return 1;
          return 0;
        });
      }

      let remainingPaise = amountPaise;
      const allocations: { invoiceId: Types.ObjectId; allocatedPaise: number }[] =
        [];

      for (const inv of openInvoices) {
        if (remainingPaise <= 0) break;
        const dueOnInv = Math.max(0, inv.totalPaise - inv.paidPaise);
        if (dueOnInv <= 0) continue;

        const allocate = Math.min(remainingPaise, dueOnInv);
        inv.paidPaise += allocate;
        inv.status = inv.paidPaise >= inv.totalPaise ? "paid" : "partial";
        await inv.save({ session: dbSession });

        allocations.push({
          invoiceId: inv._id,
          allocatedPaise: allocate,
        });
        remainingPaise -= allocate;
      }

      const [createdPayment] = await PaymentModel.create(
        [
          {
            tenancyId: tenancy._id,
            tenantId: tenancy.tenantId,
            roomId: tenancy.roomId,
            amountPaise,
            method: d.method,
            reference: d.reference || null,
            paidAt: new Date(d.paidAt),
            receiptNumber,
            allocations,
            notes: d.notes || null,
            isVoided: false,
          },
        ],
        { session: dbSession }
      );

      paymentId = String(createdPayment._id);
    });

    await recordAuditLog({
      actorId: admin.sub,
      action: "payment.record",
      entityType: "Payment",
      entityId: paymentId,
      after: {
        tenancyId: d.tenancyId,
        receiptNumber,
        amountPaise: rupeesToPositivePaise(d.amountRupees),
        method: d.method,
      },
    });

    revalidateBillingPaths();
    return { ok: true, data: { paymentId, receiptNumber } };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to record payment.",
    };
  } finally {
    await dbSession.endSession();
  }
}

export async function voidPaymentAction(
  paymentId: string
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(paymentId)) {
    return { ok: false, error: "Invalid payment ID." };
  }

  await connectToDatabase();
  const dbSession = await mongoose.startSession();

  try {
    await dbSession.withTransaction(async () => {
      const payment = await PaymentModel.findById(paymentId).session(dbSession);
      if (!payment) throw new Error("Payment not found.");
      if (payment.isVoided) throw new Error("Payment is already voided.");

      for (const alloc of payment.allocations) {
        const inv = await RentInvoiceModel.findById(alloc.invoiceId).session(
          dbSession
        );
        if (!inv) continue;
        inv.paidPaise = Math.max(0, inv.paidPaise - alloc.allocatedPaise);
        if (inv.status !== "void") {
          inv.status =
            inv.paidPaise >= inv.totalPaise
              ? "paid"
              : inv.paidPaise > 0
                ? "partial"
                : "unpaid";
        }
        await inv.save({ session: dbSession });
      }

      payment.isVoided = true;
      await payment.save({ session: dbSession });
    });

    await recordAuditLog({
      actorId: admin.sub,
      action: "payment.void",
      entityType: "Payment",
      entityId: paymentId,
      after: { isVoided: true },
    });

    revalidateBillingPaths();
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to void payment.",
    };
  } finally {
    await dbSession.endSession();
  }
}
