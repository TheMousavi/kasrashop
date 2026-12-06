import mongoose from "mongoose";

const StockAlertSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: true,
      index: true,
    },
    dismissed: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

StockAlertSchema.index({ user: 1, product: 1 }, { unique: true });

export default mongoose.models.StockAlert ||
  mongoose.model("StockAlert", StockAlertSchema);