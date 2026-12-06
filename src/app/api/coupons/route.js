import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Coupon from "@/models/Coupon";

// دریافت لیست تمام کدهای تخفیف (فقط مدیر)
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "دسترسی غیرمجاز." }, { status: 403 });
    }

    await connectToDatabase();
    const coupons = await Coupon.find({}).sort({ createdAt: -1 }).lean();

    return NextResponse.json({ coupons }, { status: 200 });
  } catch (error) {
    console.error("Get Coupons Error:", error);
    return NextResponse.json(
      { message: "خطا در دریافت کدهای تخفیف." },
      { status: 500 }
    );
  }
}

// ایجاد کد تخفیف جدید (فقط مدیر)
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "دسترسی غیرمجاز." }, { status: 403 });
    }

    const body = await request.json();
    const {
      code,
      discountType,
      discountValue,
      maxDiscountAmount,
      minOrderAmount,
      usageLimit,
      expiresAt,
      isActive,
    } = body;

    if (!code?.trim() || !discountValue) {
      return NextResponse.json(
        { message: "کد تخفیف و مقدار تخفیف الزامی هستند." },
        { status: 400 }
      );
    }

    const numericValue = Number(discountValue);
    if (discountType === "PERCENTAGE" && (numericValue < 1 || numericValue > 100)) {
      return NextResponse.json(
        { message: "درصد تخفیف باید عددی بین ۱ تا ۱۰۰ باشد." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const normalizedCode = code.trim().toUpperCase().replace(/\s+/g, "");
    const existing = await Coupon.findOne({ code: normalizedCode });
    if (existing) {
      return NextResponse.json(
        { message: "این کد تخفیف قبلاً ثبت شده است." },
        { status: 409 }
      );
    }

    // تنظیم ساعت انقضا روی انتهای روز انتخاب‌شده
    let expiryDate = null;
    if (expiresAt) {
      expiryDate = new Date(expiresAt);
      expiryDate.setHours(23, 59, 59, 999);
    }

    const newCoupon = await Coupon.create({
      code: normalizedCode,
      discountType: discountType === "FIXED" ? "FIXED" : "PERCENTAGE",
      discountValue: numericValue,
      maxDiscountAmount: Number(maxDiscountAmount || 0),
      minOrderAmount: Number(minOrderAmount || 0),
      usageLimit: Number(usageLimit || 0),
      expiresAt: expiryDate,
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    return NextResponse.json(
      {
        message: "کد تخفیف با موفقیت ایجاد شد.",
        coupon: newCoupon,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create Coupon Error:", error);
    return NextResponse.json(
      { message: "خطا در ثبت کد تخفیف." },
      { status: 500 }
    );
  }
}