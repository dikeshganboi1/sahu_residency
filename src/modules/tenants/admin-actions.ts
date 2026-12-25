"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { TenancyModel, TenantModel } from "@/lib/db/models";
import {
  deletePrivateDocument,
  uploadPrivateDocument,
} from "@/lib/media/private-storage";

const tenantPayloadSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters."),
  phone: z.string().trim().min(10, "Valid phone number is required."),
  email: z
    .union([z.string().trim().email("Invalid email."), z.literal(""), z.null()])
    .optional(),
  permanentAddress: z.string().trim().nullable().optional(),
  emergencyContact: z.string().trim().nullable().optional(),
  notes: z.string().trim().nullable().optional(),
});

export type TenantFormPayload = z.input<typeof tenantPayloadSchema>;

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

function revalidateTenantPaths(id?: string) {
  revalidatePath("/admin");
  revalidatePath("/admin/tenants");
  if (id) revalidatePath(`/admin/tenants/${id}`);
  revalidatePath("/admin/tenancies");
}

export async function createTenantAction(
  payload: TenantFormPayload
): Promise<ActionResult<{ id: string }>> {
  const session = await requireAdminSession();
  const parsed = tenantPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid tenant details.",
    };
  }

  await connectToDatabase();
  const d = parsed.data;
  const created = await TenantModel.create({
    fullName: d.fullName,
    phone: d.phone,
    email: d.email || null,
    permanentAddress: d.permanentAddress || null,
    emergencyContact: d.emergencyContact || null,
    notes: d.notes || null,
    isArchived: false,
  });

  await recordAuditLog({
    actorId: session.sub,
    action: "tenant.create",
    entityType: "Tenant",
    entityId: String(created._id),
    after: { fullName: created.fullName, phone: created.phone },
  });

  revalidateTenantPaths(String(created._id));
  return { ok: true, data: { id: String(created._id) } };
}

export async function updateTenantAction(
  tenantId: string,
  payload: TenantFormPayload
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(tenantId)) {
    return { ok: false, error: "Invalid tenant ID." };
  }

  const parsed = tenantPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid tenant details.",
    };
  }

  await connectToDatabase();
  const tenant = await TenantModel.findById(tenantId);
  if (!tenant) return { ok: false, error: "Tenant not found." };

  const before = { fullName: tenant.fullName, phone: tenant.phone };
  const d = parsed.data;

  tenant.fullName = d.fullName;
  tenant.phone = d.phone;
  tenant.email = d.email || null;
  tenant.permanentAddress = d.permanentAddress || null;
  tenant.emergencyContact = d.emergencyContact || null;
  tenant.notes = d.notes || null;
  await tenant.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "tenant.update",
    entityType: "Tenant",
    entityId: String(tenant._id),
    before,
    after: { fullName: tenant.fullName, phone: tenant.phone },
  });

  revalidateTenantPaths(tenantId);
  return { ok: true };
}

export async function archiveTenantAction(
  tenantId: string,
  isArchived: boolean
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(tenantId)) {
    return { ok: false, error: "Invalid tenant ID." };
  }

  await connectToDatabase();
  const tenant = await TenantModel.findById(tenantId);
  if (!tenant) return { ok: false, error: "Tenant not found." };

  if (isArchived) {
    const activeTenancy = await TenancyModel.findOne({
      tenantId: tenant._id,
      status: "active",
    }).lean();
    if (activeTenancy) {
      return {
        ok: false,
        error:
          "Cannot archive a tenant with an active tenancy. Complete move-out first.",
      };
    }
  }

  const before = { isArchived: tenant.isArchived };
  tenant.isArchived = isArchived;
  await tenant.save();

  await recordAuditLog({
    actorId: session.sub,
    action: isArchived ? "tenant.archive" : "tenant.restore",
    entityType: "Tenant",
    entityId: String(tenant._id),
    before,
    after: { isArchived: tenant.isArchived },
  });

  revalidateTenantPaths(tenantId);
  return { ok: true };
}

export async function uploadTenantDocumentAction(
  tenantId: string,
  formData: FormData
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(tenantId)) {
    return { ok: false, error: "Invalid tenant ID." };
  }

  const file = formData.get("file");
  const label = String(formData.get("label") ?? "").trim();

  if (!label) {
    return { ok: false, error: "Document label is required." };
  }
  if (!(file instanceof File)) {
    return { ok: false, error: "Please select a file." };
  }

  try {
    await connectToDatabase();
    const tenant = await TenantModel.findById(tenantId);
    if (!tenant) return { ok: false, error: "Tenant not found." };

    const { storageKey } = await uploadPrivateDocument(file, "tenants");
    tenant.documents.push({
      label,
      storageKey,
      uploadedAt: new Date(),
    });
    await tenant.save();

    await recordAuditLog({
      actorId: session.sub,
      action: "tenant.document_upload",
      entityType: "Tenant",
      entityId: String(tenant._id),
      after: { label, storageKey },
    });

    revalidateTenantPaths(tenantId);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to upload document.",
    };
  }
}

export async function deleteTenantDocumentAction(
  tenantId: string,
  storageKey: string
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(tenantId)) {
    return { ok: false, error: "Invalid tenant ID." };
  }

  try {
    await connectToDatabase();
    const tenant = await TenantModel.findById(tenantId);
    if (!tenant) return { ok: false, error: "Tenant not found." };

    await deletePrivateDocument(storageKey);
    tenant.documents = tenant.documents.filter(
      (doc) => doc.storageKey !== storageKey
    );
    await tenant.save();

    await recordAuditLog({
      actorId: session.sub,
      action: "tenant.document_delete",
      entityType: "Tenant",
      entityId: String(tenant._id),
      before: { storageKey },
    });

    revalidateTenantPaths(tenantId);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to delete document.",
    };
  }
}
