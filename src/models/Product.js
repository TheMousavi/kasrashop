import mongoose from "mongoose";

// تعریف ساختار ویژگی‌های متغیر (داینامیک)
const attributeSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true 
  }, // مثال: "رده سنی" یا "رنگ"
  value: { 
    type: String, 
    required: true, 
    trim: true 
  }, // مثال: "بالای ۳ سال" یا "قرمز"
});

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "نام محصول الزامی است"],
      trim: true,
      maxLength: [150, "نام محصول نمی‌تواند بیشتر از ۱۵۰ کاراکتر باشد"],
    },
    description: {
      type: String,
      required: [true, "توضیحات محصول الزامی است"],
    },
    price: {
      type: Number,
      required: [true, "قیمت محصول الزامی است"],
      min: [0, "قیمت نمی‌تواند منفی باشد"],
    },
    stock: {
      type: Number,
      required: [true, "موجودی انبار الزامی است"],
      default: 0,
      min: [0, "موجودی نمی‌تواند منفی باشد"],
    },
    images: [
      {
        type: String, // اینجا آدرس URL عکس‌ها ذخیره می‌شود
      },
    ],
    // دسته‌بندی محصول (ارتباط با مدل دسته‌بندی که بعداً می‌سازیم)
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
    },
    // ویژگی‌های داینامیک محصول (مهم‌ترین بخش برای انعطاف‌پذیری)
    attributes: [attributeSchema],
    isActive: {
      type: Boolean,
      default: true, // آیا محصول برای مشتریان قابل مشاهده است؟
    },
  },
  {
    timestamps: true, // ایجاد خودکار فیلدهای createdAt و updatedAt
  }
);

/**
 * در Next.js چون در محیط توسعه با هر بار ذخیره کد فایل‌ها دوباره اجرا می‌شوند،
 * اگر مدل از قبل ساخته شده باشد آن را می‌گیریم، وگرنه یک مدل جدید می‌سازیم.
 */
const Product = mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;