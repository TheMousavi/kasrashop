import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Setting from "@/models/Setting";

const DEFAULT_SETTINGS = {
  siteName: "KasraShop",
  siteDescription: "فروشگاه اینترنتی مدرن و منعطف",
  announcementText: "ارسال رایگان برای تمامی سفارش‌های فروشگاه KasraShop",
  announcementActive: true,
  heroBadge: "تجربه خرید سریع و مطمئن",
  heroTitle: "به فروشگاه اینترنتی KasraShop خوش آمدید",
  heroSubtitle:
    "جدیدترین محصولات با ضمانت اصالت کالا، مشخصات فنی دقیق و ارسال سریع در دسترس شماست.",
  heroButtonText: "مشاهده همه محصولات",
  heroButtonLink: "/products",
  supportPhone: "021-88000000",
  supportEmail: "info@kasrashop.ir",
  storeAddress: "تهران، خیابان ولیعصر",
  instagramUrl: "",
  telegramUrl: "",
  footerText:
    "تمامی حقوق مادی و معنوی این وب‌سایت متعلق به فروشگاه اینترنتی KasraShop است.",
};

// دریافت تنظیمات فروشگاه
export async function GET() {
  try {
    await connectToDatabase();
    const setting = await Setting.findOne({}).lean();

    return NextResponse.json(
      { settings: setting || DEFAULT_SETTINGS },
      { status: 200 }
    );
  } catch (error) {
    console.error("Get Settings Error:", error);
    return NextResponse.json(
      { message: "خطا در دریافت تنظیمات فروشگاه." },
      { status: 500 }
    );
  }
}

// ذخیره تنظیمات فروشگاه (فقط مدیر سایت)
export async function PUT(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "شما مجوز تغییر تنظیمات فروشگاه را ندارید." },
        { status: 403 }
      );
    }

    const body = await request.json();
    await connectToDatabase();

    const updatedSettings = await Setting.findOneAndUpdate(
      {},
      {
        siteName: body.siteName?.trim() || DEFAULT_SETTINGS.siteName,
        siteDescription: body.siteDescription?.trim() || "",
        announcementText: body.announcementText?.trim() || "",
        announcementActive: Boolean(body.announcementActive),
        heroBadge: body.heroBadge?.trim() || "",
        heroTitle: body.heroTitle?.trim() || DEFAULT_SETTINGS.heroTitle,
        heroSubtitle: body.heroSubtitle?.trim() || "",
        heroButtonText:
          body.heroButtonText?.trim() || DEFAULT_SETTINGS.heroButtonText,
        heroButtonLink:
          body.heroButtonLink?.trim() || DEFAULT_SETTINGS.heroButtonLink,
        supportPhone: body.supportPhone?.trim() || "",
        supportEmail: body.supportEmail?.trim() || "",
        storeAddress: body.storeAddress?.trim() || "",
        instagramUrl: body.instagramUrl?.trim() || "",
        telegramUrl: body.telegramUrl?.trim() || "",
        footerText: body.footerText?.trim() || "",
      },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    );

    return NextResponse.json(
      {
        message: "تنظیمات فروشگاه با موفقیت در دیتابیس ذخیره شد.",
        settings: updatedSettings,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update Settings Error:", error);
    return NextResponse.json(
      { message: "خطا در ذخیره‌سازی تنظیمات فروشگاه." },
      { status: 500 }
    );
  }
}