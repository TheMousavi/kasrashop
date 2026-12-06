import { NextResponse } from "next/server";
import { connectToDatabase } from "@/lib/mongodb";
import Coupon from "@/models/Coupon";

export async function POST(request) {
  try {
    const { code, cartTotal } = await request.json();

    if (!code?.trim()) {
      return NextResponse.json(
        { message: "لطفاً کد تخفیف را وارد کنید." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const coupon = await Coupon.findOne({
      code: code.trim().toUpperCase(),
    }).lean();

    if (!coupon || !coupon.isActive) {
      return NextResponse.json(
        { message: "کد تخفیف واردشده معتبر نیست یا غیرفعال شده است." },
        { status: 404 }
      );
    }

    if (coupon.expiresAt && new Date(coupon.expiresAt) < new Date()) {
      return NextResponse.json(
        { message: "مهلت استفاده از این کد تخفیف به پایان رسیده است." },
        { status: 400 }
      );
    }

    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
      return NextResponse.json(
        { message: "ظرفیت استفاده از این کد تخفیف تکمیل شده است." },
        { status: 400 }
      );
    }

    const numericTotal = Number(cartTotal || 0);
    if (coupon.minOrderAmount > 0 && numericTotal < coupon.minOrderAmount) {
      return NextResponse.json(
        {
          message: `حداقل مبلغ خرید برای استفاده از این کد ${coupon.minOrderAmount.toLocaleString(
            "fa-IR"
          )} تومان است.`,
        },
        { status: 400 }
      );
    }

    let discountAmount = 0;
    if (coupon.discountType === "PERCENTAGE") {
      discountAmount = Math.floor((numericTotal * coupon.discountValue) / 100);
      if (coupon.maxDiscountAmount > 0) {
        discountAmount = Math.min(discountAmount, coupon.maxDiscountAmount);
      }
    } else {
      discountAmount = Math.min(coupon.discountValue, numericTotal);
    }

    return NextResponse.json(
      {
        message: `کد تخفیف ${coupon.code} با موفقیت اعمال شد.`,
        coupon: {
          code: coupon.code,
          discountType: coupon.discountType,
          discountValue: coupon.discountValue,
          maxDiscountAmount: coupon.maxDiscountAmount,
          minOrderAmount: coupon.minOrderAmount,
        },
        discountAmount,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Validate Coupon Error:", error);
    return NextResponse.json(
      { message: "خطا در بررسی کد تخفیف." },
      { status: 500 }
    );
  }
}
