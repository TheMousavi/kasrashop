import mongoose from "mongoose";

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      trim: true,
      default: "",
    },
    firstName: {
      type: String,
      trim: true,
      default: "",
    },
    lastName: {
      type: String,
      trim: true,
      default: "",
    },
    email: {
      type: String,
      trim: true,
      lowercase: true,
      sparse: true,
      unique: true,
    },
    phone: {
      type: String,
      trim: true,
      sparse: true,
      unique: true,
    },
    password: {
      type: String,
      required: false,
    },
    role: {
      type: String,
      enum: ["USER", "ADMIN"],
      default: "USER",
    },
    // فیلدهای احراز هویت و اطلاعات تکمیلی
    nationalCode: {
      type: String,
      trim: true,
      default: "",
    },
    birthDate: {
      day: { type: String, default: "" },
      month: { type: String, default: "" },
      year: { type: String, default: "" },
    },
    postalCode: {
      type: String,
      trim: true,
      default: "",
    },
    cardNumber: {
      type: String,
      trim: true,
      default: "",
    },
    shebaNumber: {
      type: String,
      trim: true,
      uppercase: true,
      default: "",
    },
    isEmailVerified: {
      type: Boolean,
      default: false,
    },
    isPhoneVerified: {
      type: Boolean,
      default: false,
    },
    verificationLevel: {
      type: String,
      enum: ["BASIC", "SILVER", "GOLD"],
      default: "BASIC",
    },
    // بازدیدهای اخیر کاربر
    recentViews: [
      {
        product: {
          type: mongoose.Schema.Types.ObjectId,
          ref: "Product",
        },
        viewedAt: {
          type: Date,
          default: Date.now,
        },
      },
    ],
  },
  { timestamps: true }
);

export default mongoose.models.User || mongoose.model("User", UserSchema);