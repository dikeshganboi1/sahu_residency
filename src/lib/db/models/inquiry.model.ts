import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IInquiry {
  name: string;
  phone: string;
  email: string | null;
  message: string;
  roomSlug: string | null;
  roomId: Types.ObjectId | null;
  status:
    | "new"
    | "contacted"
    | "visit_scheduled"
    | "interested"
    | "converted"
    | "closed";
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const InquirySchema = new Schema<IInquiry>(
  {
    name: { type: String, required: true, trim: true },
    phone: { type: String, required: true, trim: true },
    email: { type: String, default: null, trim: true, lowercase: true },
    message: { type: String, required: true, trim: true },
    roomSlug: { type: String, default: null, trim: true },
    roomId: { type: Schema.Types.ObjectId, ref: "Room", default: null },
    status: {
      type: String,
      enum: [
        "new",
        "contacted",
        "visit_scheduled",
        "interested",
        "converted",
        "closed",
      ],
      default: "new",
      required: true,
    },
    notes: { type: String, default: null },
  },
  { timestamps: true }
);

export const InquiryModel: Model<IInquiry> =
  mongoose.models.Inquiry ||
  mongoose.model<IInquiry>("Inquiry", InquirySchema);
