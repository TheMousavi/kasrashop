import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import mongoose from "mongoose";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Product from "@/models/Product";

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
    if (!user || !Array.isArray(user.recentViews) || user.recentViews.length === 0) {
      return NextResponse.json({ items: [] });
    }

    const sortedEntries = [...user.recentViews]
      .filter((entry) => entry?.product && mongoose.Types.ObjectId.isValid(String(entry.product)))
      .sort((a, b) => new Date(b.viewedAt || 0) - new Date(a.viewedAt || 0));

    const productIds = sortedEntries.map(
      (entry) => new mongoose.Types.ObjectId(String(entry.product))
    );

    const products = await Product.find({ _id: { $in: productIds } })
      .select("title slug price discountPrice images stock")
      .lean();

    const productMap = new Map(
      products.map((p) => [String(p._id), JSON.parse(JSON.stringify(p))])
    );

    const items = sortedEntries
      .map((entry) => {
        const prod = productMap.get(String(entry.product));
        if (!prod) return null;
        return {
          _id: String(entry._id || prod._id),
          viewedAt: entry.viewedAt || new Date().toISOString(),
          product: prod,
        };
      })
      .filter(Boolean);

    return NextResponse.json({ items });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در دریافت بازدیدهای اخیر", items: [] },
      { status: 500 }
    );
  }
}

export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return NextResponse.json({ ok: true, guest: true });
    }

    const body = await request.json();
    const incomingIds = Array.isArray(body.productIds)
      ? body.productIds
      : body.productId
      ? [body.productId]
      : [];

    const validIds = incomingIds
      .map((id) => String(id).trim())
      .filter((id) => mongoose.Types.ObjectId.isValid(id));

    if (validIds.length === 0) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    await connectToDatabase();
    const user = await findCurrentUser(session);
    if (!user) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    const existingViews = Array.isArray(user.recentViews) ? user.recentViews : [];
    const incomingSet = new Set(validIds);

    const remainingViews = existingViews.filter(
      (item) => item?.product && !incomingSet.has(String(item.product))
    );

    const newEntries = validIds.map((id) => ({
      product: new mongoose.Types.ObjectId(id),
      viewedAt: new Date(),
    }));

    const updatedViews = [...newEntries, ...remainingViews].slice(0, 20);

    await User.updateOne(
      { _id: user._id },
      { $set: { recentViews: updatedViews } },
      { strict: false }
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}

export async function DELETE() {
  try {
    const session = await getServerSession(authOptions);
    await connectToDatabase();

    const user = await findCurrentUser(session);
    if (!user) {
      return NextResponse.json({ message: "احراز هویت الزامی است." }, { status: 401 });
    }

    await User.updateOne(
      { _id: user._id },
      { $set: { recentViews: [] } },
      { strict: false }
    );

    return NextResponse.json({ message: "تاریخچه بازدیدهای اخیر پاک شد." });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در پاک کردن تاریخچه بازدیدها" },
      { status: 500 }
    );
  }
}