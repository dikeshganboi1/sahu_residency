import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IMaintenanceRecord {
  roomId: Types.ObjectId | null;
  title: string;
  description: string;
  priority: "low" | "medium" | "high" | "urgent";
  status: "open" | "in_progress" | "completed" | "cancelled";
  costPaise: number | null;
  completedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

const MaintenanceRecordSchema = new Schema<IMaintenanceRecord>(
  {
    roomId: { type: Schema.Types.ObjectId, ref: "Room", default: null },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    priority: {
      type: String,
      enum: ["low", "medium", "high", "urgent"],
      default: "medium",
      required: true,
    },
    status: {
      type: String,
      enum: ["open", "in_progress", "completed", "cancelled"],
      default: "open",
      required: true,
    },
    costPaise: {
      type: Number,
      default: null,
      min: 0,
      validate: {
        validator: (value: number | null) =>
          value === null || Number.isInteger(value),
        message: "costPaise must be an integer or null",
      },
    },
    completedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

export const MaintenanceRecordModel: Model<IMaintenanceRecord> =
  mongoose.models.MaintenanceRecord ||
  mongoose.model<IMaintenanceRecord>(
    "MaintenanceRecord",
    MaintenanceRecordSchema
  );
