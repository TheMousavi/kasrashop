import mongoose from "mongoose";

const couponSchema = new mongoose.Schema(
  {
    code: {
      type: String,
      required: [true, "کد تخفیف الزامی است"],
      unique: true,
      uppercase: true,
      trim: true,
    },
    discountType: {
      type: String,
      enum: ["PERCENTAGE", "FIXED"],
      required: true,
      default: "PERCENTAGE",
    },
    discountValue: {
      type: Number,
      required: [true, "مقدار تخفیف الزامی است"],
      min: [1, "مقدار تخفیف باید بیشتر از صفر باشد"],
    },
    maxDiscountAmount: {
      type: Number,
      default: 0, // برای تخفیف درصدی: ۰ به معنی بدون سقف
      min: 0,
    },
    minOrderAmount: {
      type: Number,
      default: 0, // حداقل مبلغ سبد خرید برای اعمال کد
      min: 0,
    },
    usageLimit: {
      type: Number,
      default: 0, // ۰ به معنی تعداد استفاده نامحدود
      min: 0,
    },
    usedCount: {
      type: Number,
      default: 0,
    },
    expiresAt: {
      type: Date,
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Coupon = mongoose.models.Coupon || mongoose.model("Coupon", couponSchema);

export default Coupon;
