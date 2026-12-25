import { connectToDatabase } from "@/lib/db/connect";
import { RoomModel } from "@/lib/db/models";
import type { PublicRoom } from "./types";

const PUBLIC_ROOM_PROJECTION =
  "slug title roomNumber roomType description monthlyRentPaise securityDepositPaise sizeSqFt furnishingStatus availabilityStatus facilities rentalTerms images";

function serializePublicRoom(doc: {
  _id: unknown;
  slug: string;
  title: string;
  roomNumber: string;
  roomType: string;
  description: string;
  monthlyRentPaise: number;
  securityDepositPaise: number;
  sizeSqFt?: number | null;
  furnishingStatus: PublicRoom["furnishingStatus"];
  availabilityStatus: PublicRoom["availabilityStatus"];
  facilities?: string[];
  rentalTerms?: string | null;
  images?: { url: string; alt: string; order: number }[];
}): PublicRoom {
  return {
    id: String(doc._id),
    slug: doc.slug,
    title: doc.title,
    roomNumber: doc.roomNumber,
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
        alt: img.alt,
        order: img.order,
      })),
  };
}

/**
 * Returns all published, non-archived rooms for public discovery.
 * Falls back to [] if MONGODB_URI is not configured (e.g. during static build).
 */
export async function getPublishedRooms(): Promise<PublicRoom[]> {
  "use cache";
  if (!process.env.MONGODB_URI) {
    return [];
  }

  try {
    await connectToDatabase();
    const docs = await RoomModel.find({
      isPublished: true,
      isArchived: false,
    })
      .select(PUBLIC_ROOM_PROJECTION)
      .sort({ roomNumber: 1 })
      .lean();

    return docs.map((doc) => serializePublicRoom(doc));
  } catch {
    return [];
  }
}

/**
 * Returns a single published, non-archived room by its URL slug, or null.
 * Falls back to null if MONGODB_URI is not configured.
 */
export async function getPublishedRoomBySlug(
  slug: string
): Promise<PublicRoom | null> {
  "use cache";
  if (!process.env.MONGODB_URI) {
    return null;
  }

  try {
    await connectToDatabase();
    const doc = await RoomModel.findOne({
      slug: slug.toLowerCase(),
      isPublished: true,
      isArchived: false,
    })
      .select(PUBLIC_ROOM_PROJECTION)
      .lean();

    if (!doc) return null;
    return serializePublicRoom(doc);
  } catch {
    return null;
  }
}
