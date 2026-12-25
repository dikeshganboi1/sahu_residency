import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IPaymentAllocation {
  invoiceId: Types.ObjectId;
  allocatedPaise: number;
}

export interface IPayment {
  tenancyId: Types.ObjectId;
  tenantId: Types.ObjectId;
  roomId: Types.ObjectId;
  amountPaise: number;
  method: "cash" | "upi" | "bank_transfer" | "cheque" | "other";
  reference: string | null;
  paidAt: Date;
  receiptNumber: string;
  allocations: IPaymentAllocation[];
  notes: string | null;
  isVoided: boolean;
  createdAt: Date;
  updatedAt: Date;
}

const PaymentAllocationSchema = new Schema<IPaymentAllocation>(
  {
    invoiceId: {
      type: Schema.Types.ObjectId,
      ref: "RentInvoice",
      required: true,
    },
    allocatedPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "allocatedPaise must be an integer",
      },
    },
  },
  { _id: false }
);

const PaymentSchema = new Schema<IPayment>(
  {
    tenancyId: {
      type: Schema.Types.ObjectId,
      ref: "Tenancy",
      required: true,
    },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    roomId: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "amountPaise must be an integer",
      },
    },
    method: {
      type: String,
      enum: ["cash", "upi", "bank_transfer", "cheque", "other"],
      required: true,
    },
    reference: { type: String, default: null },
    paidAt: { type: Date, required: true },
    receiptNumber: { type: String, required: true, unique: true, trim: true },
    allocations: { type: [PaymentAllocationSchema], default: [] },
    notes: { type: String, default: null },
    isVoided: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export const PaymentModel: Model<IPayment> =
  mongoose.models.Payment ||
  mongoose.model<IPayment>("Payment", PaymentSchema);
