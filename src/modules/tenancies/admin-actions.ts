"use server";

import { revalidatePath } from "next/cache";
import mongoose, { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { RoomModel, TenancyModel, TenantModel } from "@/lib/db/models";
import {
  deletePrivateDocument,
  uploadPrivateDocument,
} from "@/lib/media/private-storage";

const createTenancySchema = z.object({
  roomId: z.string().min(1, "Room is required."),
  tenantId: z.string().min(1, "Tenant is required."),
  startDate: z.string().min(1, "Start date is required."),
  expectedEndDate: z.string().nullable().optional(),
  agreedRentRupees: z.coerce.number().finite().min(0),
  agreedDepositRupees: z.coerce.number().finite().min(0),
  rentDueDay: z.coerce.number().int().min(1).max(28),
  status: z.enum(["active", "upcoming"]),
  agreementSignedAt: z.string().nullable().optional(),
  agreementNotes: z.string().trim().nullable().optional(),
});

const renewTenancySchema = z.object({
  expectedEndDate: z.string().min(1, "New expected end date is required."),
  agreedRentRupees: z.coerce.number().finite().min(0).optional(),
  agreementNotes: z.string().trim().nullable().optional(),
});

const moveOutSchema = z.object({
  actualMoveOutDate: z.string().min(1, "Move-out date is required."),
  postMoveOutRoomStatus: z.enum(["available", "under_maintenance"]),
});

export interface ActionResult<T = undefined> {
  ok: boolean;
  error?: string;
  data?: T;
}

function rupeesToPaise(rupees: number): number {
  const paise = Math.round(rupees * 100);
  if (!Number.isInteger(paise) || paise < 0) {
    throw new Error("Currency amount must convert to a non-negative integer.");
  }
  return paise;
}

function revalidateTenancyPaths(tenancyId?: string, roomSlug?: string) {
  revalidatePath("/");
  revalidatePath("/rooms");
  if (roomSlug) revalidatePath(`/rooms/${roomSlug}`);
  revalidatePath("/admin");
  revalidatePath("/admin/rooms");
  revalidatePath("/admin/tenants");
  revalidatePath("/admin/tenancies");
  if (tenancyId) revalidatePath(`/admin/tenancies/${tenancyId}`);
}

export async function createTenancyAction(
  payload: z.input<typeof createTenancySchema>
): Promise<ActionResult<{ id: string }>> {
  const admin = await requireAdminSession();
  const parsed = createTenancySchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid tenancy details.",
    };
  }

  const d = parsed.data;
  if (!Types.ObjectId.isValid(d.roomId) || !Types.ObjectId.isValid(d.tenantId)) {
    return { ok: false, error: "Invalid room or tenant selection." };
  }

  await connectToDatabase();
  const dbSession = await mongoose.startSession();
  let createdId = "";
  let roomSlug = "";

  try {
    await dbSession.withTransaction(async () => {
      const [room, tenant] = await Promise.all([
        RoomModel.findById(d.roomId).session(dbSession),
        TenantModel.findById(d.tenantId).session(dbSession),
      ]);

      if (!room || room.isArchived) {
        throw new Error("Selected room does not exist or is archived.");
      }
      if (!tenant || tenant.isArchived) {
        throw new Error("Selected tenant does not exist or is archived.");
      }

      if (d.status === "active") {
        const existingActive = await TenancyModel.findOne({
          roomId: room._id,
          status: "active",
        }).session(dbSession);
        if (existingActive) {
          throw new Error(
            `Room ${room.roomNumber} already has an active tenancy. Complete move-out first.`
          );
        }
      }

      const agreedRentPaise = rupeesToPaise(d.agreedRentRupees);
      const agreedDepositPaise = rupeesToPaise(d.agreedDepositRupees);

      const [created] = await TenancyModel.create(
        [
          {
            roomId: room._id,
            tenantId: tenant._id,
            startDate: new Date(d.startDate),
            expectedEndDate: d.expectedEndDate
              ? new Date(d.expectedEndDate)
              : null,
            actualMoveOutDate: null,
            agreedRentPaise,
            agreedDepositPaise,
            rentDueDay: d.rentDueDay,
            status: d.status,
            agreement: {
              storageKey: null,
              signedAt: d.agreementSignedAt
                ? new Date(d.agreementSignedAt)
                : null,
              notes: d.agreementNotes || null,
            },
          },
        ],
        { session: dbSession }
      );

      if (d.status === "active") {
        room.availabilityStatus = "occupied";
        await room.save({ session: dbSession });
      }

      createdId = String(created._id);
      roomSlug = room.slug;
    });

    await recordAuditLog({
      actorId: admin.sub,
      action: "tenancy.create",
      entityType: "Tenancy",
      entityId: createdId,
      after: {
        roomId: d.roomId,
        tenantId: d.tenantId,
        status: d.status,
        agreedRentPaise: rupeesToPaise(d.agreedRentRupees),
      },
    });

    revalidateTenancyPaths(createdId, roomSlug);
    return { ok: true, data: { id: createdId } };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to create tenancy.",
    };
  } finally {
    await dbSession.endSession();
  }
}

export async function renewTenancyAction(
  tenancyId: string,
  payload: z.input<typeof renewTenancySchema>
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(tenancyId)) {
    return { ok: false, error: "Invalid tenancy ID." };
  }

  const parsed = renewTenancySchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid renewal details.",
    };
  }

  await connectToDatabase();
  const tenancy = await TenancyModel.findById(tenancyId);
  if (!tenancy) return { ok: false, error: "Tenancy not found." };
  if (tenancy.status === "ended") {
    return { ok: false, error: "Cannot renew an ended tenancy." };
  }

  const before = {
    expectedEndDate: tenancy.expectedEndDate,
    agreedRentPaise: tenancy.agreedRentPaise,
  };

  tenancy.expectedEndDate = new Date(parsed.data.expectedEndDate);
  if (parsed.data.agreedRentRupees !== undefined) {
    tenancy.agreedRentPaise = rupeesToPaise(parsed.data.agreedRentRupees);
  }
  if (parsed.data.agreementNotes !== undefined) {
    tenancy.agreement.notes = parsed.data.agreementNotes || null;
  }

  await tenancy.save();

  await recordAuditLog({
    actorId: admin.sub,
    action: "tenancy.renew",
    entityType: "Tenancy",
    entityId: tenancyId,
    before,
    after: {
      expectedEndDate: tenancy.expectedEndDate,
      agreedRentPaise: tenancy.agreedRentPaise,
    },
  });

  revalidateTenancyPaths(tenancyId);
  return { ok: true };
}

export async function moveOutTenancyAction(
  tenancyId: string,
  payload: z.input<typeof moveOutSchema>
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(tenancyId)) {
    return { ok: false, error: "Invalid tenancy ID." };
  }

  const parsed = moveOutSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid move-out details.",
    };
  }

  await connectToDatabase();
  const dbSession = await mongoose.startSession();
  let roomSlug = "";

  try {
    await dbSession.withTransaction(async () => {
      const tenancy = await TenancyModel.findById(tenancyId).session(dbSession);
      if (!tenancy) throw new Error("Tenancy not found.");
      if (tenancy.status === "ended") {
        throw new Error("This tenancy has already ended.");
      }

      const room = await RoomModel.findById(tenancy.roomId).session(dbSession);
      if (!room) throw new Error("Associated room not found.");

      tenancy.actualMoveOutDate = new Date(parsed.data.actualMoveOutDate);
      tenancy.status = "ended";
      await tenancy.save({ session: dbSession });

      room.availabilityStatus = parsed.data.postMoveOutRoomStatus;
      await room.save({ session: dbSession });
      roomSlug = room.slug;
    });

    await recordAuditLog({
      actorId: admin.sub,
      action: "tenancy.move_out",
      entityType: "Tenancy",
      entityId: tenancyId,
      after: {
        status: "ended",
        actualMoveOutDate: parsed.data.actualMoveOutDate,
        postMoveOutRoomStatus: parsed.data.postMoveOutRoomStatus,
      },
    });

    revalidateTenancyPaths(tenancyId, roomSlug);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error ? error.message : "Failed to complete move-out.",
    };
  } finally {
    await dbSession.endSession();
  }
}

export async function uploadTenancyAgreementAction(
  tenancyId: string,
  formData: FormData
): Promise<ActionResult> {
  const admin = await requireAdminSession();
  if (!Types.ObjectId.isValid(tenancyId)) {
    return { ok: false, error: "Invalid tenancy ID." };
  }

  const file = formData.get("file");
  if (!(file instanceof File)) {
    return { ok: false, error: "Please select an agreement file." };
  }

  try {
    await connectToDatabase();
    const tenancy = await TenancyModel.findById(tenancyId);
    if (!tenancy) return { ok: false, error: "Tenancy not found." };

    if (tenancy.agreement.storageKey) {
      await deletePrivateDocument(tenancy.agreement.storageKey);
    }

    const { storageKey } = await uploadPrivateDocument(file, "agreements");
    tenancy.agreement.storageKey = storageKey;
    if (!tenancy.agreement.signedAt) {
      tenancy.agreement.signedAt = new Date();
    }
    await tenancy.save();

    await recordAuditLog({
      actorId: admin.sub,
      action: "tenancy.agreement_upload",
      entityType: "Tenancy",
      entityId: tenancyId,
      after: { storageKey },
    });

    revalidateTenancyPaths(tenancyId);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to upload agreement.",
    };
  }
}
