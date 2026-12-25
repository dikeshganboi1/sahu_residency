import mongoose, { Schema, type Model } from "mongoose";

export interface IRoomImage {
  url: string;
  publicId: string;
  alt: string;
  order: number;
}

export interface IRoom {
  roomNumber: string;
  slug: string;
  title: string;
  roomType: string;
  description: string;
  monthlyRentPaise: number;
  securityDepositPaise: number;
  sizeSqFt: number | null;
  furnishingStatus: "UNFURNISHED" | "SEMI_FURNISHED" | "FURNISHED";
  availabilityStatus:
    | "available"
    | "occupied"
    | "reserved"
    | "available_soon"
    | "under_maintenance"
    | "inactive";
  facilities: string[];
  rentalTerms: string | null;
  images: IRoomImage[];
  isPublished: boolean;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const RoomImageSchema = new Schema<IRoomImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    alt: { type: String, required: true },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const RoomSchema = new Schema<IRoom>(
  {
    roomNumber: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true, trim: true },
    title: { type: String, required: true, trim: true },
    roomType: { type: String, required: true, trim: true },
    description: { type: String, required: true },
    monthlyRentPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "monthlyRentPaise must be an integer",
      },
    },
    securityDepositPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "securityDepositPaise must be an integer",
      },
    },
    sizeSqFt: { type: Number, default: null },
    furnishingStatus: {
      type: String,
      enum: ["UNFURNISHED", "SEMI_FURNISHED", "FURNISHED"],
      default: "UNFURNISHED",
      required: true,
    },
    availabilityStatus: {
      type: String,
      enum: [
        "available",
        "occupied",
        "reserved",
        "available_soon",
        "under_maintenance",
        "inactive",
      ],
      default: "available",
      required: true,
    },
    facilities: { type: [String], default: [] },
    rentalTerms: { type: String, default: null },
    images: { type: [RoomImageSchema], default: [] },
    isPublished: { type: Boolean, default: false },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const RoomModel: Model<IRoom> =
  mongoose.models.Room || mongoose.model<IRoom>("Room", RoomSchema);
