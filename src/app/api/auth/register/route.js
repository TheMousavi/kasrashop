import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

// تبدیل اعداد فارسی و عربی به انگلیسی
function toEnglishDigits(str = "") {
  return String(str)
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

export async function POST(request) {
  try {
    const body = await request.json();

    const firstName = String(body.firstName || "").trim();
    const lastName = String(body.lastName || "").trim();
    const password = String(body.password || "");

    // پشتیبانی از ورودی ترکیبی (contact/identifier) یا فیلدهای مجزای email و phone
    const rawContact = toEnglishDigits(
      body.contact || body.identifier || body.email || body.phone || ""
    ).trim();

    if (!firstName || firstName.length < 2) {
      return NextResponse.json(
        { message: "لطفاً نام خود را وارد کنید (حداقل ۲ کاراکتر)." },
        { status: 400 }
      );
    }

    if (!lastName || lastName.length < 2) {
      return NextResponse.json(
        { message: "لطفاً نام خانوادگی خود را وارد کنید (حداقل ۲ کاراکتر)." },
        { status: 400 }
      );
    }

    if (!rawContact) {
      return NextResponse.json(
        { message: "وارد کردن ایمیل یا شماره تلفن همراه الزامی است." },
        { status: 400 }
      );
    }

    if (!password || password.length < 6) {
      return NextResponse.json(
        { message: "رمز عبور باید حداقل ۶ کاراکتر باشد." },
        { status: 400 }
      );
    }

    let email;
    let phone;

    if (rawContact.includes("@")) {
      const normalizedEmail = rawContact.toLowerCase();
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
      if (!emailRegex.test(normalizedEmail)) {
        return NextResponse.json(
          { message: "فرمت آدرس ایمیل وارد شده صحیح نیست." },
          { status: 400 }
        );
      }
      email = normalizedEmail;
    } else {
      const normalizedPhone = rawContact.replace(/\s+|-/g, "");
      const phoneRegex = /^09\d{9}$/;
      if (!phoneRegex.test(normalizedPhone)) {
        return NextResponse.json(
          { message: "شماره موبایل باید ۱۱ رقم و با 09 شروع شود یا ایمیل معتبر وارد کنید." },
          { status: 400 }
        );
      }
      phone = normalizedPhone;
    }

    await connectToDatabase();

    // بررسی تکراری نبودن ایمیل یا شماره موبایل
    const existingQuery = email ? { email } : { phone };
    const existingUser = await User.findOne(existingQuery).lean();
    if (existingUser) {
      return NextResponse.json(
        {
          message: email
            ? "این آدرس ایمیل قبلاً در سایت ثبت شده است."
            : "این شماره تلفن همراه قبلاً در سایت ثبت شده است.",
        },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const fullName = `${firstName} ${lastName}`.trim();

    const newUserData = {
      firstName,
      lastName,
      name: fullName,
      password: hashedPassword,
      role: "USER",
      verificationLevel: "BASIC",
    };

    if (email) newUserData.email = email;
    if (phone) newUserData.phone = phone;

    const createdUser = await User.create(newUserData);

    return NextResponse.json(
      {
        message: "ثبت‌نام شما با موفقیت انجام شد.",
        user: {
          id: String(createdUser._id),
          firstName: createdUser.firstName,
          lastName: createdUser.lastName,
          name: createdUser.name,
          email: createdUser.email || "",
          phone: createdUser.phone || "",
        },
      },
      { status: 201 }
    );
  } catch (error) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { message: "این اطلاعات قبلاً برای حساب دیگری ثبت شده است." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { message: "خطا در فرآیند ثبت‌نام. لطفاً دوباره تلاش کنید." },
      { status: 500 }
    );
  }
}