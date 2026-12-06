import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import WalletTransaction from "@/models/WalletTransaction";

export const dynamic = "force-dynamic";

async function findCurrentUser(session) {
  if (!session?.user) return null;
  const conditions = [];
  if (session.user.id && mongoose.Types.ObjectId.isValid(session.user.id)) {
    conditions.push({ _id: new mongoose.Types.ObjectId(session.user.id) });
  }
  if (session.user.email) {
    conditions.push({ email: String(session.user.email).toLowerCase().trim() });
  }
  if (session.user.phone) {
    conditions.push({ phone: String(session.user.phone).trim() });
  }
  if (conditions.length === 0) return null;
  return User.findOne({ $or: conditions }).lean();
}

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    await connectToDatabase();

    const user = await findCurrentUser(session);
    if (!user) {
      return NextResponse.json({ message: "احراز هویت الزامی است." }, { status: 401 });
    }

    const transactions = await WalletTransaction.find({ user: user._id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json({
      balance: Number(user.walletBalance || 0),
      bankInfo: {
        firstName: user.firstName || "",
        lastName: user.lastName || "",
        shebaNumber: user.shebaNumber || "",
        cardNumber: user.cardNumber || "",
        verificationLevel: user.verificationLevel || "BASIC",
      },
      transactions: JSON.parse(JSON.stringify(transactions)),
    });
  } catch {
    return NextResponse.json(
      { message: "خطا در دریافت اطلاعات کیف پول" },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    await connectToDatabase();

    const user = await findCurrentUser(session);
    if (!user) {
      return NextResponse.json({ message: "احراز هویت الزامی است." }, { status: 401 });
    }

    const body = await request.json();
    const action = body.action; // "DEPOSIT" | "WITHDRAW"
    const amount = Number(body.amount || 0);
    const trackingCode = `TRX-${Date.now().toString().slice(-7)}`;

    if (action === "DEPOSIT") {
      if (!amount || amount < 10000) {
        return NextResponse.json(
          { message: "حداقل مبلغ شارژ کیف پول ۱۰,۰۰۰ تومان است." },
          { status: 400 }
        );
      }

      await User.updateOne(
        { _id: user._id },
        { $inc: { walletBalance: amount } },
        { strict: false }
      );

      await WalletTransaction.create({
        user: user._id,
        type: "DEPOSIT",
        amount,
        status: "COMPLETED",
        description: "افزایش موجودی آنلاین کیف پول",
        trackingCode,
      });

      return NextResponse.json({
        message: `مبلغ ${amount.toLocaleString("fa-IR")} تومان به کیف پول شما اضافه شد.`,
      });
    }

    if (action === "WITHDRAW") {
      const currentBalance = Number(user.walletBalance || 0);

      if (!user.shebaNumber || !/^IR\d{24}$/.test(user.shebaNumber)) {
        return NextResponse.json(
          {
            message:
              "ابتدا شماره شبای ۲۶ کاراکتری خود را در بخش «اطلاعات هویتی و احراز هویت» ثبت کنید.",
          },
          { status: 400 }
        );
      }

      if (!amount || amount < 50000) {
        return NextResponse.json(
          { message: "حداقل مبلغ قابل برداشت از کیف پول ۵۰,۰۰۰ تومان است." },
          { status: 400 }
        );
      }

      if (amount > currentBalance) {
        return NextResponse.json(
          { message: "مبلغ درخواستی بیشتر از موجودی فعلی کیف پول شماست." },
          { status: 400 }
        );
      }

      await User.updateOne(
        { _id: user._id },
        { $inc: { walletBalance: -amount } },
        { strict: false }
      );

      await WalletTransaction.create({
        user: user._id,
        type: "WITHDRAWAL",
        amount,
        status: "PENDING",
        description: `درخواست تسویه بانکی به شبا ${user.shebaNumber}`,
        shebaNumber: user.shebaNumber,
        cardNumber: user.cardNumber || "",
        trackingCode,
      });

      return NextResponse.json({
        message: "درخواست تسویه وجه ثبت شد و حداکثر ظرف ۲۴ ساعت کاری به شبای شما واریز می‌شود.",
      });
    }

    return NextResponse.json({ message: "عملیات نامعتبر است." }, { status: 400 });
  } catch {
    return NextResponse.json(
      { message: "خطا در پردازش تراکنش کیف پول" },
      { status: 500 }
    );
  }
}