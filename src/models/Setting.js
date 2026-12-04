import mongoose from "mongoose";

const settingSchema = new mongoose.Schema(
  {
    siteName: { type: String, required: true }, // مثال: کسری شاپ
    logoUrl: { type: String },
    contactPhone: { type: String },
    contactEmail: { type: String },
    shippingCost: { type: Number, default: 0 }, // هزینه ارسال ثابت
    themeColors: {
      primary: { type: String, default: "#2563eb" }, // رنگ اصلی سایت (کد هگز)
      secondary: { type: String, default: "#1e40af" },
    },
  },
  { timestamps: true }
);

const Setting = mongoose.models.Setting || mongoose.model("Setting", settingSchema);

export default Setting;