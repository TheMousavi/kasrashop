import mongoose from "mongoose";

const categorySchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "نام دسته‌بندی الزامی است"],
      trim: true,
      unique: true, // نام هر دسته باید یکتا باشد
    },
    // برای آدرس‌دهی در URL (مثلا kasrashop.com/category/board-games)
    slug: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
    },
    image: {
      type: String, // آدرس عکس یا آیکون دسته‌بندی
    },
    // کلید طلایی برای ساختار درختی: ارجاع به خود مدل Category
    parentCategory: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      default: null, // اگر null باشد، یعنی این یک دسته‌بندی اصلی (ریشه) است
    },
  },
  {
    timestamps: true,
  }
);

const Category = mongoose.models.Category || mongoose.model("Category", categorySchema);

export default Category;