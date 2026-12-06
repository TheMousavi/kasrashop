import mongoose from "mongoose";

const announcementSlideSchema = new mongoose.Schema({
  badge: {
    type: String,
    trim: true,
    default: "اطلاعیه",
  },
  date: {
    type: String,
    trim: true,
    default: "",
  },
  title: {
    type: String,
    required: [true, "عنوان اطلاعیه الزامی است"],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
    default: "",
  },
  buttonText: {
    type: String,
    trim: true,
    default: "مشاهده",
  },
  buttonLink: {
    type: String,
    trim: true,
    default: "/products",
  },
  theme: {
    type: String,
    enum: ["blue", "emerald", "rose", "slate", "amber"],
    default: "blue",
  },
  isActive: {
    type: Boolean,
    default: true,
  },
});

const settingSchema = new mongoose.Schema(
  {
    // مشخصات هویتی و سئوی سایت
    siteName: {
      type: String,
      default: "KasraShop",
      trim: true,
    },
    siteDescription: {
      type: String,
      default: "فروشگاه اینترنتی مدرن و منعطف با ارسال سریع و ضمانت اصالت کالا",
      trim: true,
    },
    logo: {
      type: String,
      default: "",
      trim: true,
    },

    // تنظیمات بخش بنر اصلی (Hero)
    heroTitle: {
      type: String,
      default: "تجربه خریدی هوشمند، سریع و مطمئن",
      trim: true,
    },
    heroSubtitle: {
      type: String,
      default: "",
      trim: true,
    },
    heroButtonText: {
      type: String,
      default: "مشاهده همه محصولات",
      trim: true,
    },
    heroButtonLink: {
      type: String,
      default: "/products",
      trim: true,
    },
    heroImage: {
      type: String,
      default: "",
      trim: true,
    },
    bannerTitle: {
      type: String,
      default: "",
      trim: true,
    },
    bannerSubtitle: {
      type: String,
      default: "",
      trim: true,
    },
    bannerImage: {
      type: String,
      default: "",
      trim: true,
    },

    // نوار اطلاع‌رسانی بالای هدر
    announcementText: {
      type: String,
      default: "",
      trim: true,
    },
    topBarText: {
      type: String,
      default: "",
      trim: true,
    },
    isAnnouncementActive: {
      type: Boolean,
      default: false,
    },

    // اطلاعات تماس و فوتر
    phone: {
      type: String,
      default: "",
      trim: true,
    },
    contactPhone: {
      type: String,
      default: "",
      trim: true,
    },
    email: {
      type: String,
      default: "",
      trim: true,
    },
    contactEmail: {
      type: String,
      default: "",
      trim: true,
    },
    address: {
      type: String,
      default: "",
      trim: true,
    },
    contactAddress: {
      type: String,
      default: "",
      trim: true,
    },

    // شبکه‌های اجتماعی و ارسال
    instagram: {
      type: String,
      default: "",
      trim: true,
    },
    telegram: {
      type: String,
      default: "",
      trim: true,
    },
    whatsapp: {
      type: String,
      default: "",
      trim: true,
    },
    shippingCost: {
      type: Number,
      default: 0,
      min: 0,
    },
    freeShippingThreshold: {
      type: Number,
      default: 0,
      min: 0,
    },

    // آرایه اسلایدهای اطلاعیه و اخبار صفحه اصلی
    announcements: {
      type: [announcementSlideSchema],
      default: undefined,
    },
  },
  {
    timestamps: true,
    strict: false,
  }
);

const Setting =
  mongoose.models.Setting || mongoose.model("Setting", settingSchema);

export default Setting;