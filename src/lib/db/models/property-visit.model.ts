import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IPropertyVisit {
  name: string;
  phone: string;
  preferredDate: Date;
  preferredTimeSlot: string;
  roomSlug: string | null;
  roomId: Types.ObjectId | null;
  status: "requested" | "confirmed" | "rescheduled" | "completed" | "cancelled";
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const PropertyVisitSchema = new Schema<IPropertyVisit>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    preferredDate: { type: Date, required: true },
    preferredTimeSlot: { type: String, required: true, trim: true },
    roomSlug: { type: String, default: null, trim: true },
    roomId: { type: Schema.Types.ObjectId, ref: "Room", default: null },
    status: {
      type: String,
      enum: ["requested", "confirmed", "rescheduled", "completed", "cancelled"],
      default: "requested",
      required: true,
    },
    notes: { type: String, default: null },
  },
  { timestamps: true }
);

export const PropertyVisitModel: Model<IPropertyVisit> =
  mongoose.models.PropertyVisit ||
  mongoose.model<IPropertyVisit>("PropertyVisit", PropertyVisitSchema);
