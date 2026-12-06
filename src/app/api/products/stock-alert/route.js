import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Product from "@/models/Product";
import StockAlert from "@/models/StockAlert";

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

export async function GET(request) {
  try {
    const session = await getServerSession(authOptions);
    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    await connectToDatabase();
    const user = await findCurrentUser(session);
    if (!user) {
      return NextResponse.json({ subscribed: false, restockedAlerts: [] });
    }

    // بررسی وضعیت اشتراک برای یک محصول خاص
    if (productId && mongoose.Types.ObjectId.isValid(productId)) {
      const existing = await StockAlert.findOne({
        user: user._id,
        product: productId,
        dismissed: false,
      }).lean();
      return NextResponse.json({ subscribed: Boolean(existing) });
    }

    // دریافت کالاهایی که کاربر منتظر موجود شدنشان بوده و اکنون موجود شده‌اند
    const alerts = await StockAlert.find({
      user: user._id,
      dismissed: false,
    })
      .populate({
        path: "product",
        model: Product,
        select: "title slug stock price discountPrice",
      })
      .lean();

    const restockedAlerts = alerts
      .filter((a) => a.product && Number(a.product.stock || 0) > 0)
      .map((a) => ({
        alertId: String(a._id),
        productId: String(a.product._id),
        title: a.product.title,
        slug: a.product.slug || String(a.product._id),
        stock: a.product.stock,
      }));

    return NextResponse.json({ restockedAlerts });
  } catch {
    return NextResponse.json({ subscribed: false, restockedAlerts: [] });
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    await connectToDatabase();

    const user = await findCurrentUser(session);
    if (!user) {
      return NextResponse.json(
        { message: "برای فعال‌سازی اطلاع‌رسانی موجودی وارد حساب کاربری شوید." },
        { status: 401 }
      );
    }

    const { productId } = await request.json();
    if (!productId || !mongoose.Types.ObjectId.isValid(productId)) {
      return NextResponse.json({ message: "شناسه محصول نامعتبر است." }, { status: 400 });
    }

    const existing = await StockAlert.findOne({
      user: user._id,
      product: productId,
      dismissed: false,
    });

    if (existing) {
      await StockAlert.deleteOne({ _id: existing._id });
      return NextResponse.json({
        subscribed: false,
        message: "اطلاع‌رسانی موجودی برای این کالا غیرفعال شد.",
      });
    }

    await StockAlert.findOneAndUpdate(
      { user: user._id, product: productId },
      { $set: { dismissed: false } },
      { upsert: true, new: true }
    );

    return NextResponse.json({
      subscribed: true,
      message: "ثبت شد! به محض موجود شدن کالا در زنگوله اعلانات به شما خبر می‌دهیم.",
    });
  } catch {
    return NextResponse.json(
      { message: "خطا در ثبت درخواست اطلاع‌رسانی" },
      { status: 500 }
    );
  }
}