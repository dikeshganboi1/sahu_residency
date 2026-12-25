import mongoose, { Schema, type Model, type Types } from "mongoose";

export interface IExpense {
  amountPaise: number;
  category: string;
  date: Date;
  method: string;
  roomId: Types.ObjectId | null;
  description: string;
  attachmentKey: string | null;
  createdAt: Date;
  updatedAt: Date;
}

const ExpenseSchema = new Schema<IExpense>(
  {
    amountPaise: {
      type: Number,
      required: true,
      min: 1,
      validate: {
        validator: Number.isInteger,
        message: "amountPaise must be an integer",
      },
    },
    category: { type: String, required: true, trim: true },
    date: { type: Date, required: true },
    method: { type: String, required: true, trim: true },
    roomId: { type: Schema.Types.ObjectId, ref: "Room", default: null },
    description: { type: String, required: true, trim: true },
    attachmentKey: { type: String, default: null },
  },
  { timestamps: true }
);

export const ExpenseModel: Model<IExpense> =
  mongoose.models.Expense ||
  mongoose.model<IExpense>("Expense", ExpenseSchema);
