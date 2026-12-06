import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Order from "@/models/Order";
import Setting from "@/models/Setting";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ message: "احراز هویت الزامی است." }, { status: 401 });
    }

    await connectToDatabase();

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

    const user = conditions.length ? await User.findOne({ $or: conditions }).lean() : null;
    if (!user) {
      return NextResponse.json({ orders: [] });
    }

    const [orders, setting] = await Promise.all([
      Order.find({ user: user._id }).sort({ createdAt: -1 }).lean(),
      Setting.findOne({}).lean(),
    ]);

    return NextResponse.json({
      orders: JSON.parse(JSON.stringify(orders)),
      buyerProfile: {
        fullName:
          `${user.firstName || ""} ${user.lastName || ""}`.trim() ||
          user.name ||
          "خریدار گرامی",
        nationalCode: user.nationalCode || "ثبت نشده",
        postalCode: user.postalCode || "ثبت نشده",
        phone: user.phone || "",
        email: user.email || "",
      },
      sellerName: setting?.siteName || "فروشگاه اینترنتی KasraShop",
    });
  } catch {
    return NextResponse.json(
      { message: "خطا در دریافت سفارش‌های کاربر" },
      { status: 500 }
    );
  }
}