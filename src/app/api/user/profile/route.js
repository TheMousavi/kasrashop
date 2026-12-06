import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

// اعتبارسنجی کد ملی ۱۰ رقمی ایران
function isValidIranianNationalCode(code) {
  if (!/^\d{10}$/.test(code)) return false;
  if (/^(\d)\1{9}$/.test(code)) return false;
  const check = Number(code[9]);
  let sum = 0;
  for (let i = 0; i < 9; i++) {
    sum += Number(code[i]) * (10 - i);
  }
  const remainder = sum % 11;
  return remainder < 2 ? check === remainder : check === 11 - remainder;
}

// محاسبه خودکار سطح احراز هویت کاربر
function computeVerificationLevel(user) {
  const hasBasicIdentity =
    Boolean(user.firstName) &&
    Boolean(user.lastName) &&
    Boolean(user.nationalCode) &&
    Boolean(user.postalCode);

  const hasFinancialInfo =
    Boolean(user.cardNumber) && Boolean(user.shebaNumber);

  const hasContactVerified =
    Boolean(user.isPhoneVerified) || Boolean(user.isEmailVerified);

  if (hasBasicIdentity && hasFinancialInfo && hasContactVerified) {
    return "GOLD";
  }
  if (hasBasicIdentity || hasContactVerified) {
    return "SILVER";
  }
  return "BASIC";
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email && !session?.user?.id) {
      return NextResponse.json({ message: "لطفاً وارد حساب شوید." }, { status: 401 });
    }

    await connectToDatabase();
    const query = session.user.id
      ? { _id: session.user.id }
      : { email: session.user.email };

    const user = await User.findOne(query).select("-password").lean();
    if (!user) {
      return NextResponse.json({ message: "کاربر یافت نشد." }, { status: 404 });
    }

    return NextResponse.json({ user: JSON.parse(JSON.stringify(user)) });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در دریافت اطلاعات کاربری" },
      { status: 500 }
    );
  }
}

export async function PUT(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email && !session?.user?.id) {
      return NextResponse.json({ message: "لطفاً وارد حساب شوید." }, { status: 401 });
    }

    await connectToDatabase();
    const body = await request.json();

    const query = session.user.id
      ? { _id: session.user.id }
      : { email: session.user.email };

    const user = await User.findOne(query);
    if (!user) {
      return NextResponse.json({ message: "کاربر یافت نشد." }, { status: 404 });
    }

    // عملیات تایید شماره تلفن همراه یا ایمیل
    if (body.action === "VERIFY_CONTACT") {
      const { target, code } = body; // target: "phone" | "email"
      if (!code || String(code).trim().length < 4) {
        return NextResponse.json(
          { message: "کد تایید وارد شده معتبر نیست." },
          { status: 400 }
        );
      }

      if (target === "phone") {
        if (body.value) user.phone = String(body.value).trim();
        user.isPhoneVerified = true;
      } else if (target === "email") {
        if (body.value) user.email = String(body.value).trim().toLowerCase();
        user.isEmailVerified = true;
      }

      user.verificationLevel = computeVerificationLevel(user);
      await user.save();

      const safeUser = user.toObject();
      delete safeUser.password;

      return NextResponse.json({
        message:
          target === "phone"
            ? "شماره تلفن همراه با موفقیت تایید شد."
            : "آدرس ایمیل با موفقیت تایید شد.",
        user: safeUser,
      });
    }

    // به‌روزرسانی اطلاعات هویتی و بانکی
    const firstName = String(body.firstName ?? user.firstName ?? "").trim();
    const lastName = String(body.lastName ?? user.lastName ?? "").trim();
    const nationalCode = String(body.nationalCode ?? user.nationalCode ?? "").trim();
    const postalCode = String(body.postalCode ?? user.postalCode ?? "").trim();
    const rawCard = String(body.cardNumber ?? user.cardNumber ?? "").replace(/\D/g, "");
    const rawSheba = String(body.shebaNumber ?? user.shebaNumber ?? "")
      .replace(/\s+/g, "")
      .toUpperCase();
    const phone = String(body.phone ?? user.phone ?? "").trim();
    const email = String(body.email ?? user.email ?? "").trim().toLowerCase();

    if (nationalCode && !isValidIranianNationalCode(nationalCode)) {
      return NextResponse.json(
        { message: "کد ملی وارد شده معتبر نیست (باید ۱۰ رقم صحیح باشد)." },
        { status: 400 }
      );
    }

    if (postalCode && !/^\d{10}$/.test(postalCode)) {
      return NextResponse.json(
        { message: "کد پستی باید دقیقاً ۱۰ رقم بدون خط تیره باشد." },
        { status: 400 }
      );
    }

    if (rawCard && rawCard.length !== 16) {
      return NextResponse.json(
        { message: "شماره کارت بانکی باید ۱۶ رقم باشد." },
        { status: 400 }
      );
    }

    if (rawSheba && !/^IR\d{24}$/.test(rawSheba)) {
      return NextResponse.json(
        { message: "شماره شبا باید با IR شروع شده و مجموعاً ۲۶ کاراکتر باشد." },
        { status: 400 }
      );
    }

    if (phone && phone !== user.phone) {
      user.phone = phone;
      user.isPhoneVerified = false;
    }

    if (email && email !== user.email) {
      user.email = email;
      user.isEmailVerified = false;
    }

    user.firstName = firstName;
    user.lastName = lastName;
    if (firstName || lastName) {
      user.name = `${firstName} ${lastName}`.trim();
    }
    user.nationalCode = nationalCode;
    user.postalCode = postalCode;
    user.cardNumber = rawCard;
    user.shebaNumber = rawSheba;

    if (body.birthDate && typeof body.birthDate === "object") {
      user.birthDate = {
        day: String(body.birthDate.day || ""),
        month: String(body.birthDate.month || ""),
        year: String(body.birthDate.year || ""),
      };
    }

    user.verificationLevel = computeVerificationLevel(user);
    await user.save();

    const safeUser = user.toObject();
    delete safeUser.password;

    return NextResponse.json({
      message: "اطلاعات هویتی و حساب کاربری با موفقیت ذخیره شد.",
      user: safeUser,
    });
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { message: "این ایمیل یا شماره موبایل قبلاً برای حساب دیگری ثبت شده است." },
        { status: 400 }
      );
    }
    return NextResponse.json(
      { message: "خطا در ذخیره اطلاعات حساب کاربری" },
      { status: 500 }
    );
  }
}