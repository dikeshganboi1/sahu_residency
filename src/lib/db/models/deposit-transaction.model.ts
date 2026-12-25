import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IDepositTransaction {
  tenancyId: Types.ObjectId;
  tenantId: Types.ObjectId;
  type: "collection" | "refund" | "deduction";
  amountPaise: number;
  reason: string;
  date: Date;
  method: string;
  notes: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const DepositTransactionSchema = new Schema<IDepositTransaction>(
  {
    tenancyId: {
      type: Schema.Types.ObjectId,
      ref: "Tenancy",
      required: true,
    },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    type: {
      type: String,
      enum: ["collection", "refund", "deduction"],
      required: true,
    },
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "amountPaise must be an integer",
      },
    },
    reason: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    method: { type: String, required: true, trim: true },
    notes: { type: String, default: null },
  },
  { timestamps: true }
);

export const DepositTransactionModel: Model<IDepositTransaction> =
  mongoose.models.DepositTransaction ||
  mongoose.model<IDepositTransaction>(
    "DepositTransaction",
    DepositTransactionSchema
  );
