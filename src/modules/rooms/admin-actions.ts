"use server";

import { revalidatePath } from "next/cache";
import { Types } from "mongoose";
import { z } from "zod";
import { recordAuditLog } from "@/lib/audit";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { RoomModel } from "@/lib/db/models";
import { deletePublicImage, uploadPublicImage } from "@/lib/media/cloudinary";

const availabilityEnum = z.enum([
  "available",
  "occupied",
  "reserved",
  "available_soon",
  "under_maintenance",
  "inactive",
]);

const furnishingEnum = z.enum([
  "UNFURNISHED",
  "SEMI_FURNISHED",
  "FURNISHED",
]);

const roomPayloadSchema = z.object({
  roomNumber: z.string().trim().min(1, "Room number is required."),
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .regex(
      /^[a-z0-9]+(?:-[a-z0-9]+)*$/,
      "Slug must contain only lowercase letters, numbers, and hyphens."
    ),
  title: z.string().trim().min(2, "Title must be at least 2 characters."),
  roomType: z.string().trim().min(1, "Room type is required."),
  description: z.string().trim().min(10, "Description is too short."),
  monthlyRentRupees: z.coerce
    .number()
    .finite()
    .min(0, "Monthly rent cannot be negative."),
  securityDepositRupees: z.coerce
    .number()
    .finite()
    .min(0, "Security deposit cannot be negative."),
  sizeSqFt: z
    .union([z.coerce.number().finite().positive(), z.literal(""), z.null()])
    .optional(),
  furnishingStatus: furnishingEnum,
  availabilityStatus: availabilityEnum,
  facilities: z.array(z.string().trim().min(1)).default([]),
  rentalTerms: z.string().trim().nullable().optional(),
  isPublished: z.boolean().default(false),
});

export type RoomFormPayload = z.input<typeof roomPayloadSchema>;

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

function revalidateRoomPaths(slug?: string) {
  revalidatePath("/");
  revalidatePath("/rooms");
  if (slug) {
    revalidatePath(`/rooms/${slug}`);
  }
  revalidatePath("/admin");
  revalidatePath("/admin/rooms");
}

export async function createRoomAction(
  payload: RoomFormPayload
): Promise<ActionResult<{ id: string }>> {
  const session = await requireAdminSession();
  const parsed = roomPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid room details.",
    };
  }

  try {
    await connectToDatabase();
    const d = parsed.data;

    const existing = await RoomModel.findOne({
      $or: [{ roomNumber: d.roomNumber }, { slug: d.slug }],
    }).lean();
    if (existing) {
      return {
        ok: false,
        error: "A room with this room number or slug already exists.",
      };
    }

    const monthlyRentPaise = rupeesToPaise(d.monthlyRentRupees);
    const securityDepositPaise = rupeesToPaise(d.securityDepositRupees);
    const sizeSqFt =
      d.sizeSqFt === undefined || d.sizeSqFt === null || d.sizeSqFt === ""
        ? null
        : Math.round(Number(d.sizeSqFt));

    const created = await RoomModel.create({
      roomNumber: d.roomNumber,
      slug: d.slug,
      title: d.title,
      roomType: d.roomType,
      description: d.description,
      monthlyRentPaise,
      securityDepositPaise,
      sizeSqFt,
      furnishingStatus: d.furnishingStatus,
      availabilityStatus: d.availabilityStatus,
      facilities: d.facilities,
      rentalTerms: d.rentalTerms || null,
      isPublished: d.isPublished,
      isArchived: false,
    });

    await recordAuditLog({
      actorId: session.sub,
      action: "room.create",
      entityType: "Room",
      entityId: String(created._id),
      after: {
        roomNumber: created.roomNumber,
        slug: created.slug,
        monthlyRentPaise,
        availabilityStatus: created.availabilityStatus,
        isPublished: created.isPublished,
      },
    });

    revalidateRoomPaths(created.slug);
    return { ok: true, data: { id: String(created._id) } };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to create room.",
    };
  }
}

export async function updateRoomAction(
  roomId: string,
  payload: RoomFormPayload
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(roomId)) {
    return { ok: false, error: "Invalid room ID." };
  }

  const parsed = roomPayloadSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Invalid room details.",
    };
  }

  try {
    await connectToDatabase();
    const room = await RoomModel.findById(roomId);
    if (!room) {
      return { ok: false, error: "Room not found." };
    }

    const d = parsed.data;
    const conflict = await RoomModel.findOne({
      _id: { $ne: room._id },
      $or: [{ roomNumber: d.roomNumber }, { slug: d.slug }],
    }).lean();
    if (conflict) {
      return {
        ok: false,
        error: "Another room already uses this room number or slug.",
      };
    }

    const before = {
      roomNumber: room.roomNumber,
      slug: room.slug,
      monthlyRentPaise: room.monthlyRentPaise,
      availabilityStatus: room.availabilityStatus,
      isPublished: room.isPublished,
    };

    const previousSlug = room.slug;
    room.roomNumber = d.roomNumber;
    room.slug = d.slug;
    room.title = d.title;
    room.roomType = d.roomType;
    room.description = d.description;
    room.monthlyRentPaise = rupeesToPaise(d.monthlyRentRupees);
    room.securityDepositPaise = rupeesToPaise(d.securityDepositRupees);
    room.sizeSqFt =
      d.sizeSqFt === undefined || d.sizeSqFt === null || d.sizeSqFt === ""
        ? null
        : Math.round(Number(d.sizeSqFt));
    room.furnishingStatus = d.furnishingStatus;
    room.availabilityStatus = d.availabilityStatus;
    room.facilities = d.facilities;
    room.rentalTerms = d.rentalTerms || null;
    room.isPublished = d.isPublished;

    await room.save();

    await recordAuditLog({
      actorId: session.sub,
      action: "room.update",
      entityType: "Room",
      entityId: String(room._id),
      before,
      after: {
        roomNumber: room.roomNumber,
        slug: room.slug,
        monthlyRentPaise: room.monthlyRentPaise,
        availabilityStatus: room.availabilityStatus,
        isPublished: room.isPublished,
      },
    });

    revalidateRoomPaths(previousSlug);
    revalidateRoomPaths(room.slug);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to update room.",
    };
  }
}

export async function toggleRoomPublishedAction(
  roomId: string,
  isPublished: boolean
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(roomId)) {
    return { ok: false, error: "Invalid room ID." };
  }

  await connectToDatabase();
  const room = await RoomModel.findById(roomId);
  if (!room) return { ok: false, error: "Room not found." };

  const before = { isPublished: room.isPublished };
  room.isPublished = isPublished;
  await room.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "room.toggle_published",
    entityType: "Room",
    entityId: String(room._id),
    before,
    after: { isPublished: room.isPublished },
  });

  revalidateRoomPaths(room.slug);
  return { ok: true };
}

export async function archiveRoomAction(
  roomId: string,
  isArchived: boolean
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(roomId)) {
    return { ok: false, error: "Invalid room ID." };
  }

  await connectToDatabase();
  const room = await RoomModel.findById(roomId);
  if (!room) return { ok: false, error: "Room not found." };

  const before = { isArchived: room.isArchived, isPublished: room.isPublished };
  room.isArchived = isArchived;
  if (isArchived) {
    room.isPublished = false;
  }
  await room.save();

  await recordAuditLog({
    actorId: session.sub,
    action: isArchived ? "room.archive" : "room.restore",
    entityType: "Room",
    entityId: String(room._id),
    before,
    after: { isArchived: room.isArchived, isPublished: room.isPublished },
  });

  revalidateRoomPaths(room.slug);
  return { ok: true };
}

export async function updateRoomAvailabilityAction(
  roomId: string,
  availabilityStatus: z.infer<typeof availabilityEnum>
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(roomId)) {
    return { ok: false, error: "Invalid room ID." };
  }
  const parsed = availabilityEnum.safeParse(availabilityStatus);
  if (!parsed.success) {
    return { ok: false, error: "Invalid availability status." };
  }

  await connectToDatabase();
  const room = await RoomModel.findById(roomId);
  if (!room) return { ok: false, error: "Room not found." };

  const before = { availabilityStatus: room.availabilityStatus };
  room.availabilityStatus = parsed.data;
  await room.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "room.update_availability",
    entityType: "Room",
    entityId: String(room._id),
    before,
    after: { availabilityStatus: room.availabilityStatus },
  });

  revalidateRoomPaths(room.slug);
  return { ok: true };
}

export async function uploadRoomImageAction(
  roomId: string,
  formData: FormData
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(roomId)) {
    return { ok: false, error: "Invalid room ID." };
  }

  const file = formData.get("file");
  const alt = String(formData.get("alt") ?? "").trim();

  if (!(file instanceof File)) {
    return { ok: false, error: "Please select an image file." };
  }

  try {
    await connectToDatabase();
    const room = await RoomModel.findById(roomId);
    if (!room) return { ok: false, error: "Room not found." };

    const uploaded = await uploadPublicImage(file, "sahu-residency/rooms");
    const nextOrder =
      room.images.length > 0
        ? Math.max(...room.images.map((i) => i.order)) + 1
        : 0;

    room.images.push({
      url: uploaded.url,
      publicId: uploaded.publicId,
      alt: alt || `${room.title} photo`,
      order: nextOrder,
    });
    await room.save();

    await recordAuditLog({
      actorId: session.sub,
      action: "room.image_upload",
      entityType: "Room",
      entityId: String(room._id),
      after: { publicId: uploaded.publicId, url: uploaded.url },
    });

    revalidateRoomPaths(room.slug);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to upload image.",
    };
  }
}

export async function reorderRoomImagesAction(
  roomId: string,
  orderedPublicIds: string[]
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(roomId)) {
    return { ok: false, error: "Invalid room ID." };
  }

  await connectToDatabase();
  const room = await RoomModel.findById(roomId);
  if (!room) return { ok: false, error: "Room not found." };

  const orderMap = new Map<string, number>();
  orderedPublicIds.forEach((pid, index) => orderMap.set(pid, index));

  room.images = room.images
    .map((img) => ({
      url: img.url,
      publicId: img.publicId,
      alt: img.alt,
      order: orderMap.get(img.publicId) ?? img.order,
    }))
    .sort((a, b) => a.order - b.order);

  await room.save();

  await recordAuditLog({
    actorId: session.sub,
    action: "room.image_reorder",
    entityType: "Room",
    entityId: String(room._id),
    after: { orderedPublicIds },
  });

  revalidateRoomPaths(room.slug);
  return { ok: true };
}

export async function deleteRoomImageAction(
  roomId: string,
  publicId: string
): Promise<ActionResult> {
  const session = await requireAdminSession();
  if (!Types.ObjectId.isValid(roomId)) {
    return { ok: false, error: "Invalid room ID." };
  }

  try {
    await connectToDatabase();
    const room = await RoomModel.findById(roomId);
    if (!room) return { ok: false, error: "Room not found." };

    await deletePublicImage(publicId);
    room.images = room.images.filter((img) => img.publicId !== publicId);
    await room.save();

    await recordAuditLog({
      actorId: session.sub,
      action: "room.image_delete",
      entityType: "Room",
      entityId: String(room._id),
      before: { publicId },
    });

    revalidateRoomPaths(room.slug);
    return { ok: true };
  } catch (error) {
    return {
      ok: false,
      error: error instanceof Error ? error.message : "Failed to delete image.",
    };
  }
}
