import mongoose from "mongoose";

const orderItemSchema = new mongoose.Schema({
  product: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "Product",
    required: true,
  },
  title: { type: String, required: true },
  price: { type: Number, required: true }, // قیمت در زمان ثبت سفارش
  quantity: { type: Number, required: true, min: 1 },
  // اگر محصول ویژگی داینامیک داشت (مثل رنگ قرمز) اینجا ذخیره می‌شود
  selectedAttributes: mongoose.Schema.Types.Mixed, 
});

const orderSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: [orderItemSchema],
    totalAmount: {
      type: Number,
      required: true,
    },
    shippingAddress: {
      city: String,
      postalCode: String,
      fullAddress: String,
    },
    paymentStatus: {
      type: String,
      enum: ["PENDING", "PAID", "FAILED"],
      default: "PENDING", // در انتظار پرداخت
    },
    shippingStatus: {
      type: String,
      enum: ["PROCESSING", "SHIPPED", "DELIVERED", "CANCELLED"],
      default: "PROCESSING", // در حال پردازش
    },
    trackingCode: {
      type: String, // کد رهگیری پستی
    },
  },
  { timestamps: true }
);

const Order = mongoose.models.Order || mongoose.model("Order", orderSchema);

export default Order;