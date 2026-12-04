import mongoose from "mongoose";

const productSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "عنوان محصول الزامی است"],
      trim: true,
    },
    slug: {
      type: String,
      required: [true, "نامک (Slug) محصول الزامی است"],
      unique: true,
      lowercase: true,
      trim: true,
    },
    description: {
      type: String,
      default: "",
      trim: true,
    },
    price: {
      type: Number,
      required: [true, "قیمت محصول الزامی است"],
      min: [0, "قیمت نمی‌تواند منفی باشد"],
    },
    discountPrice: {
      type: Number,
      default: 0,
      min: [0, "قیمت تخفیف نمی‌تواند منفی باشد"],
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: [0, "موجودی انبار نمی‌تواند منفی باشد"],
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Category",
      required: [true, "انتخاب دسته‌بندی الزامی است"],
    },
    soldCount: {
      type: Number,
      default: 0,
      min: [0, "تعداد فروش نمی‌تواند منفی باشد"],
    },
    images: [
      {
        type: String,
        trim: true,
      },
    ],
    specifications: [
      {
        key: { type: String, trim: true },
        value: { type: String, trim: true },
      },
    ],
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

const Product =
  mongoose.models.Product || mongoose.model("Product", productSchema);

export default Product;