import mongoose from "mongoose";

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "نام و نام خانوادگی الزامی است"],
    },
    email: {
      type: String,
      required: [true, "ایمیل الزامی است"],
      unique: true,
      lowercase: true,
    },
    password: {
      type: String,
      // اگر کاربر با گوگل لاگین کند، ممکن است پسورد نداشته باشد
      required: false, 
    },
    phone: {
      type: String,
    },
    role: {
      type: String,
      enum: ["USER", "ADMIN"], // فقط این دو نقش مجاز هستند
      default: "USER",
    },
    addresses: [
      {
        title: String, // مثلا: خانه، محل کار
        city: String,
        postalCode: String,
        fullAddress: String,
      },
    ],
  },
  { timestamps: true }
);

const User = mongoose.models.User || mongoose.model("User", userSchema);

export default User;