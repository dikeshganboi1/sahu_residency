import { Types } from "mongoose";
import { requireAdminSession } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/connect";
import { RoomModel } from "@/lib/db/models";
import type {
  PublicRoomImage,
  RoomAvailabilityStatus,
  RoomFurnishingStatus,
} from "./types";

export interface AdminRoomImage extends PublicRoomImage {
  publicId: string;
}

export interface AdminRoom {
  id: string;
  roomNumber: string;
  slug: string;
  title: string;
  roomType: string;
  description: string;
  monthlyRentPaise: number;
  securityDepositPaise: number;
  sizeSqFt: number | null;
  furnishingStatus: RoomFurnishingStatus;
  availabilityStatus: RoomAvailabilityStatus;
  facilities: string[];
  rentalTerms: string | null;
  images: AdminRoomImage[];
  isPublished: boolean;
  isArchived: boolean;
  updatedAt: string;
}

function serializeRoom(doc: {
  _id: Types.ObjectId;
  roomNumber: string;
  slug: string;
  title: string;
  roomType: string;
  description: string;
  monthlyRentPaise: number;
  securityDepositPaise: number;
  sizeSqFt: number | null;
  furnishingStatus: RoomFurnishingStatus;
  availabilityStatus: RoomAvailabilityStatus;
  facilities: string[];
  rentalTerms: string | null;
  images: { url: string; publicId: string; alt: string; order: number }[];
  isPublished: boolean;
  isArchived: boolean;
  updatedAt: Date;
}): AdminRoom {
  return {
    id: String(doc._id),
    roomNumber: doc.roomNumber,
    slug: doc.slug,
    title: doc.title,
    roomType: doc.roomType,
    description: doc.description,
    monthlyRentPaise: doc.monthlyRentPaise,
    securityDepositPaise: doc.securityDepositPaise,
    sizeSqFt: doc.sizeSqFt ?? null,
    furnishingStatus: doc.furnishingStatus,
    availabilityStatus: doc.availabilityStatus,
    facilities: doc.facilities ?? [],
    rentalTerms: doc.rentalTerms ?? null,
    images: [...(doc.images ?? [])]
      .sort((a, b) => a.order - b.order)
      .map((img) => ({
        url: img.url,
        publicId: img.publicId,
        alt: img.alt,
        order: img.order,
      })),
    isPublished: Boolean(doc.isPublished),
    isArchived: Boolean(doc.isArchived),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

export async function getAdminRooms(): Promise<AdminRoom[]> {
  await requireAdminSession();
  await connectToDatabase();
  const docs = await RoomModel.find()
    .sort({ isArchived: 1, roomNumber: 1 })
    .lean();
  return docs.map((doc) => serializeRoom(doc));
}

export async function getAdminRoomById(id: string): Promise<AdminRoom | null> {
  await requireAdminSession();
  if (!Types.ObjectId.isValid(id)) return null;
  await connectToDatabase();
  const doc = await RoomModel.findById(id).lean();
  if (!doc) return null;
  return serializeRoom(doc);
}
