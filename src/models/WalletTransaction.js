import mongoose from "mongoose";

const WalletTransactionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ["DEPOSIT", "WITHDRAWAL", "CASHBACK", "REFUND", "PURCHASE"],
      required: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 1000,
    },
    status: {
      type: String,
      enum: ["COMPLETED", "PENDING", "REJECTED"],
      default: "COMPLETED",
    },
    description: {
      type: String,
      trim: true,
      default: "",
    },
    shebaNumber: {
      type: String,
      trim: true,
      default: "",
    },
    cardNumber: {
      type: String,
      trim: true,
      default: "",
    },
    trackingCode: {
      type: String,
      trim: true,
      default: "",
    },
  },
  { timestamps: true }
);

export default mongoose.models.WalletTransaction ||
  mongoose.model("WalletTransaction", WalletTransactionSchema);