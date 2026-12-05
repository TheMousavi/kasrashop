import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Review from "@/models/Review";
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
    ).lean();

    if (!user) {
      return NextResponse.json({ reviews: [] });
    }

    const reviews = await Review.find({ user: user._id })
      .populate({
        path: "product",
        model: Product,
        select: "title slug images price discountPrice",
      })
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({
      reviews: JSON.parse(JSON.stringify(reviews)),
    });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در دریافت دیدگاه‌های کاربر" },
      { status: 500 }
    );
  }
}

export async function DELETE(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.email && !session?.user?.id) {
      return NextResponse.json({ message: "احراز هویت الزامی است." }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const reviewId = searchParams.get("id");
    if (!reviewId) {
      return NextResponse.json({ message: "شناسه دیدگاه نامعتبر است." }, { status: 400 });
    }

    await connectToDatabase();
    const user = await User.findOne(
      session.user.id ? { _id: session.user.id } : { email: session.user.email }
    ).lean();

    await Review.findOneAndDelete({ _id: reviewId, user: user._id });

    return NextResponse.json({ message: "دیدگاه شما با موفقیت حذف شد." });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در حذف دیدگاه" },
      { status: 500 }
    );
  }
}