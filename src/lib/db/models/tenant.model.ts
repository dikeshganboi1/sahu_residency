import mongoose, { Schema, type Model } from "mongoose";

export interface ITenantDocument {
  label: string;
  storageKey: string;
  uploadedAt: Date;
}

export interface ITenant {
  fullName: string;
  phone: string;
  email: string | null;
  permanentAddress: string | null;
  emergencyContact: string | null;
  documents: ITenantDocument[];
  notes: string | null;
  isArchived: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const TenantDocumentSchema = new Schema<ITenantDocument>(
  {
    label: { type: String, required: true },
    storageKey: { type: String, required: true },
    uploadedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const TenantSchema = new Schema<ITenant>(
  {
    fullName: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: null, trim: true, lowercase: true },
    permanentAddress: { type: String, default: null },
    emergencyContact: { type: String, default: null },
    documents: { type: [TenantDocumentSchema], default: [] },
    notes: { type: String, default: null },
    isArchived: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const TenantModel: Model<ITenant> =
  mongoose.models.Tenant || mongoose.model<ITenant>("Tenant", TenantSchema);
