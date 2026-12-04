import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Order from "@/models/Order";
import Product from "@/models/Product";
import User from "@/models/User";
import Coupon from "@/models/Coupon";

const _userModel = User;

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "لطفاً ابتدا وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    await connectToDatabase();

    const filter =
      session.user.role === "ADMIN" ? {} : { user: session.user.id };

    const orders = await Order.find(filter)
      .populate("user", "name email phone")
      .sort({ createdAt: -1 });

    return NextResponse.json({ orders }, { status: 200 });
  } catch (error) {
    console.error("Get Orders Error:", error);
    return NextResponse.json(
      { message: "خطا در دریافت لیست سفارش‌ها." },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "برای ثبت سفارش باید وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { items, shippingAddress, couponCode } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { message: "سبد خرید شما خالی است." },
        { status: 400 }
      );
    }

    if (
      !shippingAddress?.fullName ||
      !shippingAddress?.phone ||
      !shippingAddress?.city ||
      !shippingAddress?.fullAddress
    ) {
      return NextResponse.json(
        { message: "لطفاً نام تحویل‌گیرنده، شماره تماس، شهر و نشانی کامل را وارد کنید." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    let totalAmount = 0;
    let itemsTotalAfterProductDiscount = 0;
    const verifiedItems = [];

    for (const item of items) {
      const dbProduct = await Product.findById(item.productId);

      if (!dbProduct || !dbProduct.isActive) {
        return NextResponse.json(
          { message: `محصول «${item.title}» در حال حاضر قابل سفارش نیست.` },
          { status: 400 }
        );
      }

      if (dbProduct.stock < item.quantity) {
        return NextResponse.json(
          {
            message: `موجودی محصول «${dbProduct.title}» کافی نیست (موجودی فعلی: ${dbProduct.stock} عدد).`,
          },
          { status: 400 }
        );
      }

      const unitFinalPrice =
        dbProduct.discountPrice > 0 && dbProduct.discountPrice < dbProduct.price
          ? dbProduct.discountPrice
          : dbProduct.price;

      totalAmount += dbProduct.price * item.quantity;
      itemsTotalAfterProductDiscount += unitFinalPrice * item.quantity;

      verifiedItems.push({
        product: dbProduct._id,
        title: dbProduct.title,
        price: dbProduct.price,
        discountPrice: dbProduct.discountPrice || 0,
        quantity: item.quantity,
        image: dbProduct.images?.[0] || "",
      });
    }

    // بررسی مجدد کد تخفیف در سرور
    let appliedCouponDoc = null;
    let couponDiscount = 0;

    if (couponCode?.trim()) {
      const dbCoupon = await Coupon.findOne({
        code: couponCode.trim().toUpperCase(),
      });

      const isExpired =
        dbCoupon?.expiresAt && new Date(dbCoupon.expiresAt) < new Date();
      const isExhausted =
        dbCoupon?.usageLimit > 0 && dbCoupon.usedCount >= dbCoupon.usageLimit;
      const isBelowMin =
        dbCoupon?.minOrderAmount > 0 &&
        itemsTotalAfterProductDiscount < dbCoupon.minOrderAmount;

      if (!dbCoupon || !dbCoupon.isActive || isExpired || isExhausted || isBelowMin) {
        return NextResponse.json(
          { message: "کد تخفیف انتخاب‌شده دیگر معتبر نیست. لطفاً سبد خرید را بررسی کنید." },
          { status: 400 }
        );
      }

      appliedCouponDoc = dbCoupon;
      if (dbCoupon.discountType === "PERCENTAGE") {
        couponDiscount = Math.floor(
          (itemsTotalAfterProductDiscount * dbCoupon.discountValue) / 100
        );
        if (dbCoupon.maxDiscountAmount > 0) {
          couponDiscount = Math.min(couponDiscount, dbCoupon.maxDiscountAmount);
        }
      } else {
        couponDiscount = Math.min(
          dbCoupon.discountValue,
          itemsTotalAfterProductDiscount
        );
      }
    }

    const finalAmount = Math.max(
      0,
      itemsTotalAfterProductDiscount - couponDiscount
    );
    const discountAmount = totalAmount - finalAmount;
    const orderNumber = `KS-${Date.now().toString().slice(-6)}${Math.floor(
      10 + Math.random() * 90
    )}`;

    const newOrder = await Order.create({
      user: session.user.id,
      orderNumber,
      items: verifiedItems,
      shippingAddress: {
        fullName: shippingAddress.fullName.trim(),
        phone: shippingAddress.phone.trim(),
        city: shippingAddress.city.trim(),
        postalCode: shippingAddress.postalCode
          ? shippingAddress.postalCode.trim()
          : "",
        fullAddress: shippingAddress.fullAddress.trim(),
      },
      totalAmount,
      discountAmount,
      couponCode: appliedCouponDoc ? appliedCouponDoc.code : "",
      couponDiscount,
      finalAmount,
      status: "PENDING",
    });

    // کاهش موجودی انبار کالاها
// کاهش موجودی انبار و افزایش شمارنده فروش کالاها
    for (const item of verifiedItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: {
          stock: -item.quantity,
          soldCount: item.quantity,
        },
      });
    }

    // افزایش شمارنده استفاده از کد تخفیف
    if (appliedCouponDoc) {
      await Coupon.findByIdAndUpdate(appliedCouponDoc._id, {
        $inc: { usedCount: 1 },
      });
    }

    return NextResponse.json(
      {
        message: "سفارش شما با موفقیت ثبت شد.",
        order: newOrder,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create Order Error:", error);
    return NextResponse.json(
      { message: "خطا در ثبت سفارش. لطفاً دوباره تلاش کنید." },
      { status: 500 }
    );
  }
}