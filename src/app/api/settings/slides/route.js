import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Setting from "@/models/Setting";

const ALLOWED_THEMES = ["blue", "emerald", "rose", "slate", "amber"];

// دریافت لیست اسلایدهای اطلاعیه
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز." },
        { status: 403 }
      );
    }

    await connectToDatabase();
    const setting = await Setting.findOne({}).select("announcements").lean();

    const slides = Array.isArray(setting?.announcements)
      ? setting.announcements.map((item) => ({
          ...item,
          _id: item._id.toString(),
        }))
      : null;

    return NextResponse.json({ slides }, { status: 200 });
  } catch (error) {
    console.error("Get Slides Error:", error);
    return NextResponse.json(
      { message: "خطا در دریافت اسلایدهای اطلاعیه." },
      { status: 500 }
    );
  }
}

// ذخیره کامل آرایه اسلایدها (افزودن، ویرایش، حذف و تغییر ترتیب)
export async function PUT(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { slides } = body;

    if (!Array.isArray(slides)) {
      return NextResponse.json(
        { message: "فرمت داده‌های ارسالی نامعتبر است." },
        { status: 400 }
      );
    }

    const sanitizedSlides = [];
    for (const slide of slides) {
      if (!slide.title?.trim()) {
        return NextResponse.json(
          { message: "عنوان برای تمام اسلایدها الزامی است." },
          { status: 400 }
        );
      }

      sanitizedSlides.push({
        badge: slide.badge?.trim() || "اطلاعیه",
        date: slide.date?.trim() || "",
        title: slide.title.trim(),
        description: slide.description?.trim() || "",
        buttonText: slide.buttonText?.trim() || "مشاهده",
        buttonLink: slide.buttonLink?.trim() || "/products",
        theme: ALLOWED_THEMES.includes(slide.theme) ? slide.theme : "blue",
        isActive: slide.isActive !== undefined ? Boolean(slide.isActive) : true,
      });
    }

    await connectToDatabase();

    const updatedSetting = await Setting.findOneAndUpdate(
      {},
      { $set: { announcements: sanitizedSlides } },
      { new: true, upsert: true, setDefaultsOnInsert: true }
    )
      .select("announcements")
      .lean();

    const savedSlides = (updatedSetting?.announcements || []).map((item) => ({
      ...item,
      _id: item._id.toString(),
    }));

    return NextResponse.json(
      {
        message: "تغییرات اسلایدر اطلاعیه‌ها با موفقیت ذخیره شد.",
        slides: savedSlides,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Save Slides Error:", error);
    return NextResponse.json(
      { message: "خطا در ذخیره‌سازی اسلایدها." },
      { status: 500 }
    );
  }
}