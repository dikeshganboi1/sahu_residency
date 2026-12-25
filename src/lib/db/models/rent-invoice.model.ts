import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IInvoiceLineItem {
  label: string;
  type:
    | "base_rent"
    | "electricity_fixed"
    | "electricity_meter"
    | "water"
    | "maintenance"
    | "adjustment";
  amountPaise: number;
}

export interface IRentInvoice {
  tenancyId: Types.ObjectId;
  roomId: Types.ObjectId;
  tenantId: Types.ObjectId;
  billingMonth: string; // YYYY-MM
  dueDate: Date;
  lineItems: IInvoiceLineItem[];
  totalPaise: number;
  paidPaise: number;
  status: "unpaid" | "partial" | "paid" | "void";
  createdAt: Date;
  updatedAt: Date;
}

const InvoiceLineItemSchema = new Schema<IInvoiceLineItem>(
  {
    label: { type: String, required: true },
    type: {
      type: String,
      enum: [
        "base_rent",
        "electricity_fixed",
        "electricity_meter",
        "water",
        "maintenance",
        "adjustment",
      ],
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      validate: {
        validator: Number.isInteger,
        message: "amountPaise must be an integer",
      },
    },
  },
  { _id: false }
);

const RentInvoiceSchema = new Schema<IRentInvoice>(
  {
    tenancyId: {
      type: Schema.Types.ObjectId,
      ref: "Tenancy",
      required: true,
    },
    roomId: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    billingMonth: {
      type: String,
      required: true,
      match: /^\d{4}-\d{2}$/,
    },
    dueDate: { type: Date, required: true },
    lineItems: { type: [InvoiceLineItemSchema], default: [] },
    totalPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "totalPaise must be an integer",
      },
    },
    paidPaise: {
      type: Number,
      default: 0,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "paidPaise must be an integer",
      },
    },
    status: {
      type: String,
      enum: ["unpaid", "partial", "paid", "void"],
      default: "unpaid",
      required: true,
    },
  },
  { timestamps: true }
);

RentInvoiceSchema.index({ tenancyId: 1, billingMonth: 1 }, { unique: true });

export const RentInvoiceModel: Model<IRentInvoice> =
  mongoose.models.RentInvoice ||
  mongoose.model<IRentInvoice>("RentInvoice", RentInvoiceSchema);
