import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Coupon from "@/models/Coupon";
import Product from "@/models/Product";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email && !session?.user?.id) {
      return NextResponse.json({ message: "احراز هویت الزامی است." }, { status: 401 });
    }

    await connectToDatabase();
    const user = await User.findOne(
      session.user.id ? { _id: session.user.id } : { email: session.user.email }
    )
      .populate({
        path: "recentViews.product",
        model: Product,
        select: "title category",
      })
      .lean();

    if (!user) {
      return NextResponse.json({ giftCards: [] });
    }

    const shortUserId = String(user._id).slice(-5).toUpperCase();
    const giftCards = [];

    // ۱. کارت هدیه ویژه تولد (اگر کاربر تاریخ تولد خود را ثبت کرده باشد)
    const hasBirthDate = Boolean(user.birthDate?.day && user.birthDate?.month);
    if (hasBirthDate) {
      const bdayCode = `BDAY-${user.birthDate.month}${user.birthDate.day}-${shortUserId}`;
      const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000);

      // ثبت خودکار کد تخفیف در سیستم کوپن‌ها برای اعمال واقعی در سبد خرید
      await Coupon.findOneAndUpdate(
        { code: bdayCode },
        {
          $setOnInsert: {
            code: bdayCode,
            discountType: "PERCENTAGE",
            discountValue: 25,
            minOrderAmount: 0,
            usageLimit: 1,
            expiresAt,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      ).catch(() => null);

      giftCards.push({
        id: "gift-birthday",
        category: "BIRTHDAY",
        badge: "هدیه ویژه تولد 🎂",
        title: `کارت هدیه ۲۵٪ تخفیف زادروز (${user.birthDate.day} / ${user.birthDate.month})`,
        description:
          "این کارت هدیه اختصاصی بر اساس تاریخ تولد ثبت‌شده در اطلاعات هویتی شما صادر شده است.",
        code: bdayCode,
        discountText: "۲۵٪ تخفیف بدون محدودیت مبلغ",
        theme: "from-rose-600 via-pink-600 to-amber-500",
        isUnlocked: true,
      });
    } else {
      giftCards.push({
        id: "gift-birthday-locked",
        category: "BIRTHDAY",
        badge: "هدیه تولد (قفل) 🔒",
        title: "کارت هدیه ۲۵٪ ویژه روز تولد شما",
        description:
          "تاریخ تولد خود را در بخش «اطلاعات هویتی» ثبت کنید تا کد هدیه تولد به صورت خودکار فعال شود.",
        code: "",
        discountText: "۲۵٪ تخفیف اختصاصی",
        theme: "from-slate-700 to-slate-800",
        isUnlocked: false,
      });
    }

    // ۲. کارت هدیه تکمیل احراز هویت (طلایی)
    if (user.verificationLevel === "GOLD") {
      const kycCode = `VIPGOLD-${shortUserId}`;
      const expiresAt = new Date(Date.now() + 45 * 24 * 60 * 60 * 1000);

      await Coupon.findOneAndUpdate(
        { code: kycCode },
        {
          $setOnInsert: {
            code: kycCode,
            discountType: "FIXED",
            discountValue: 150000,
            minOrderAmount: 500000,
            usageLimit: 1,
            expiresAt,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      ).catch(() => null);

      giftCards.push({
        id: "gift-kyc",
        category: "KYC",
        badge: "پاداش احراز هویت طلایی 🏅",
        title: "کارت هدیه ۱۵۰,۰۰۰ تومانی تکمیل اطلاعات هویتی",
        description:
          "به پاس تکمیل اطلاعات هویتی، بانکی و تایید شماره تماس/ایمیل به حساب شما تعلق گرفت.",
        code: kycCode,
        discountText: "۱۵۰,۰۰۰ تومان اعتبار خرید",
        theme: "from-amber-500 via-orange-500 to-yellow-600",
        isUnlocked: true,
      });
    } else {
      giftCards.push({
        id: "gift-kyc-locked",
        category: "KYC",
        badge: "پاداش احراز هویت 🔒",
        title: "کارت هدیه ۱۵۰,۰۰۰ تومانی احراز هویت کامل",
        description:
          "با تکمیل کد ملی، کد پستی، شماره کارت/شبا و تایید موبایل یا ایمیل، این کارت هدیه فعال می‌شود.",
        code: "",
        discountText: "۱۵۰,۰۰۰ تومان اعتبار هدیه",
        theme: "from-slate-700 to-slate-800",
        isUnlocked: false,
      });
    }

    // ۳. کارت هدیه هوشمند بر اساس بازدیدهای اخیر کاربر
    const recentList = Array.isArray(user.recentViews) ? user.recentViews : [];
    const lastViewedProduct = recentList.find((item) => item?.product?.title)?.product;

    if (lastViewedProduct) {
      const interestCode = `SMART15-${shortUserId}`;
      const expiresAt = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);

      await Coupon.findOneAndUpdate(
        { code: interestCode },
        {
          $setOnInsert: {
            code: interestCode,
            discountType: "PERCENTAGE",
            discountValue: 15,
            minOrderAmount: 0,
            usageLimit: 1,
            expiresAt,
            isActive: true,
          },
        },
        { upsert: true, new: true }
      ).catch(() => null);

      giftCards.push({
        id: "gift-smart-interest",
        category: "INTEREST",
        badge: "پیشنهاد هوشمند بر اساس بازدیدها ✨",
        title: `۱۵٪ تخفیف ویژه برای خرید «${lastViewedProduct.title}» و کالاهای مشابه`,
        description:
          "سیستم هوشمند فروشگاه بر اساس کالاهایی که اخیراً بررسی کرده‌اید این کد تخفیف را برای شما ساخته است.",
        code: interestCode,
        discountText: "۱۵٪ تخفیف خرید سریع",
        theme: "from-blue-600 via-indigo-600 to-violet-700",
        isUnlocked: true,
      });
    }

    return NextResponse.json({
      giftCards,
      verificationLevel: user.verificationLevel || "BASIC",
    });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در دریافت کارت‌های هدیه" },
      { status: 500 }
    );
  }
}