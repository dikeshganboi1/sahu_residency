import mongoose, { Schema, type Model } from "mongoose";

export interface IGalleryImage {
  url: string;
  publicId: string;
  category:
    | "Exterior"
    | "Rooms"
    | "Bathrooms"
    | "Kitchen"
    | "Common Areas"
    | "Parking";
  caption: string | null;
  order: number;
}

export interface ISettings {
  key: "default";
  propertyProfile: {
    name: string;
    businessType: string;
    addressFull: string;
    city: string;
    state: string;
    country: string;
    pinCode: string | null;
  };
  contact: {
    phone: string | null;
    whatsapp: string | null;
    email: string | null;
    mapCoordinates: string | null;
    googleMapsEmbedUrl?: string | null;
  };
  billingDefaults: {
    defaultRentDueDay: number;
    receiptPrefix?: string;
    currency: "INR";
  };
  receiptSequence: number;
  expenseCategories: string[];
  galleryImages?: IGalleryImage[];
  cmsContent: {
    heroHeadline: string | null;
    heroSubheadline: string | null;
    aboutSummary: string | null;
    rentalPolicies?: string | null;
    seoTitle?: string | null;
    seoDescription?: string | null;
  };
  createdAt: Date;
  updatedAt: Date;
}

const GalleryImageSchema = new Schema<IGalleryImage>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    category: {
      type: String,
      enum: [
        "Exterior",
        "Rooms",
        "Bathrooms",
        "Kitchen",
        "Common Areas",
        "Parking",
      ],
      required: true,
    },
    caption: { type: String, default: null },
    order: { type: Number, default: 0 },
  },
  { _id: false }
);

const SettingsSchema = new Schema<ISettings>(
  {
    key: {
      type: String,
      enum: ["default"],
      default: "default",
      unique: true,
      required: true,
    },
    propertyProfile: {
      name: { type: String, required: true },
      businessType: { type: String, required: true },
      addressFull: { type: String, required: true },
      city: { type: String, required: true },
      state: { type: String, required: true },
      country: { type: String, required: true },
      pinCode: { type: String, default: null },
    },
    contact: {
      phone: { type: String, default: null },
      whatsapp: { type: String, default: null },
      email: { type: String, default: null },
      mapCoordinates: { type: String, default: null },
      googleMapsEmbedUrl: { type: String, default: null },
    },
    billingDefaults: {
      defaultRentDueDay: { type: Number, default: 5, min: 1, max: 28 },
      receiptPrefix: { type: String, default: "SR-" },
      currency: { type: String, enum: ["INR"], default: "INR" },
    },
    receiptSequence: {
      type: Number,
      default: 0,
      min: 0,
    },
    expenseCategories: {
      type: [String],
      default: [
        "Maintenance",
        "Electricity",
        "Water",
        "Cleaning",
        "Taxes",
        "Other",
      ],
    },
    galleryImages: {
      type: [GalleryImageSchema],
      default: [],
    },
    cmsContent: {
      heroHeadline: { type: String, default: null },
      heroSubheadline: { type: String, default: null },
      aboutSummary: { type: String, default: null },
      rentalPolicies: { type: String, default: null },
      seoTitle: { type: String, default: null },
      seoDescription: { type: String, default: null },
    },
  },
  { timestamps: true }
);

export const SettingsModel: Model<ISettings> =
  mongoose.models.Settings ||
  mongoose.model<ISettings>("Settings", SettingsSchema);
