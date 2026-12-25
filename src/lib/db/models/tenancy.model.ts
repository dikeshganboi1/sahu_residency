import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface ITenancyAgreement {
  storageKey: string | null;
  signedAt: Date | null;
  notes: string | null;
}

export interface ITenancy {
  roomId: Types.ObjectId;
  tenantId: Types.ObjectId;
  startDate: Date;
  expectedEndDate: Date | null;
  actualMoveOutDate: Date | null;
  agreedRentPaise: number;
  agreedDepositPaise: number;
  rentDueDay: number;
  status: "active" | "upcoming" | "ended";
  agreement: ITenancyAgreement;
  createdAt: Date;
  updatedAt: Date;
}

const TenancyAgreementSchema = new Schema<ITenancyAgreement>(
  {
    storageKey: { type: String, default: null },
    signedAt: { type: Date, default: null },
    notes: { type: String, default: null },
  },
  { _id: false }
);

const TenancySchema = new Schema<ITenancy>(
  {
    roomId: { type: Schema.Types.ObjectId, ref: "Room", required: true },
    tenantId: { type: Schema.Types.ObjectId, ref: "Tenant", required: true },
    startDate: { type: Date, required: true },
    expectedEndDate: { type: Date, default: null },
    actualMoveOutDate: { type: Date, default: null },
    agreedRentPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "agreedRentPaise must be an integer",
      },
    },
    agreedDepositPaise: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator: Number.isInteger,
        message: "agreedDepositPaise must be an integer",
      },
    },
    rentDueDay: { type: Number, required: true, min: 1, max: 28, default: 5 },
    status: {
      type: String,
      enum: ["active", "upcoming", "ended"],
      default: "active",
      required: true,
    },
    agreement: {
      type: TenancyAgreementSchema,
      default: () => ({ storageKey: null, signedAt: null, notes: null }),
    },
  },
  { timestamps: true }
);

TenancySchema.index(
  { roomId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "active" },
  }
);

export const TenancyModel: Model<ITenancy> =
  mongoose.models.Tenancy ||
  mongoose.model<ITenancy>("Tenancy", TenancySchema);
