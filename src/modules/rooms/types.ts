export type RoomAvailabilityStatus =
  | "available"
  | "occupied"
  | "reserved"
  | "available_soon"
  | "under_maintenance"
  | "inactive";

export type RoomFurnishingStatus =
  | "UNFURNISHED"
  | "SEMI_FURNISHED"
  | "FURNISHED";

export interface PublicRoomImage {
  url: string;
  alt: string;
  order: number;
}

/**
 * Public-safe projection of a published room for Sahu Residency.
 * Strictly excludes any tenant, tenancy, or internal financial ledger fields.
 */
export interface PublicRoom {
  id: string;
  slug: string;
  title: string;
  roomNumber: string;
  roomType: string;
  description: string;
  monthlyRentPaise: number;
  securityDepositPaise: number;
  sizeSqFt: number | null;
  furnishingStatus: RoomFurnishingStatus;
  availabilityStatus: RoomAvailabilityStatus;
  facilities: string[];
  rentalTerms: string | null;
  images: PublicRoomImage[];
}
