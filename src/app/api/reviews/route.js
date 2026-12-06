import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Review from "@/models/Review";
import Product from "@/models/Product";
import User from "@/models/User";
import Order from "@/models/Order";

const _productModel = Product;
const _userModel = User;

// دریافت نظرات یک محصول (عمومی) یا کل نظرات فروشگاه (فقط مدیر)
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const productId = searchParams.get("productId");

    if (productId) {
      const reviews = await Review.find({
        product: productId,
        isApproved: true,
      })
        .populate("user", "name")
        .sort({ createdAt: -1 })
        .lean();

      const totalReviews = reviews.length;
      const averageRating =
        totalReviews > 0
          ? Number(
              (
                reviews.reduce((sum, item) => sum + item.rating, 0) /
                totalReviews
              ).toFixed(1)
            )
          : 0;

      return NextResponse.json(
        { reviews, totalReviews, averageRating },
        { status: 200 }
      );
    }

    // اگر productId ارسال نشده بود، فقط مدیر مجاز به دریافت کل دیدگاه‌هاست
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز." },
        { status: 403 }
      );
    }

    const allReviews = await Review.find({})
      .populate("user", "name email")
      .populate("product", "title slug")
      .sort({ createdAt: -1 })
      .lean();

    return NextResponse.json({ reviews: allReviews }, { status: 200 });
  } catch (error) {
    console.error("Get Reviews Error:", error);
    return NextResponse.json(
      { message: "خطا در دریافت دیدگاه‌ها." },
      { status: 500 }
    );
  }
}

// ثبت دیدگاه جدید توسط کاربر لاگین‌شده
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "برای ثبت دیدگاه ابتدا وارد حساب کاربری خود شوید." },
        { status: 401 }
      );
    }

    const body = await request.json();
    const { productId, rating, title, comment } = body;

    if (!productId || !rating || !comment?.trim()) {
      return NextResponse.json(
        { message: "امتیاز و متن دیدگاه الزامی هستند." },
        { status: 400 }
      );
    }

    const numericRating = Number(rating);
    if (numericRating < 1 || numericRating > 5) {
      return NextResponse.json(
        { message: "امتیاز باید بین ۱ تا ۵ باشد." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    // جلوگیری از ثبت چند دیدگاه تکراری توسط یک کاربر روی یک محصول
    const existingReview = await Review.findOne({
      product: productId,
      user: session.user.id,
    });

    if (existingReview) {
      return NextResponse.json(
        { message: "شما قبلاً برای این محصول دیدگاه ثبت کرده‌اید." },
        { status: 409 }
      );
    }

    // بررسی اینکه آیا کاربر این محصول را قبلاً خریداری کرده است یا خیر
    const hasBought = await Order.exists({
      user: session.user.id,
      "items.product": productId,
      status: { $ne: "CANCELLED" },
    });

    const newReview = await Review.create({
      product: productId,
      user: session.user.id,
      rating: numericRating,
      title: title ? title.trim() : "",
      comment: comment.trim(),
      isVerifiedBuyer: Boolean(hasBought),
      isApproved: false,
    });

    return NextResponse.json(
      {
        message: "دیدگاه شما ثبت شد و پس از تایید مدیر در صفحه محصول نمایش داده می‌شود.",
        review: newReview,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create Review Error:", error);
    return NextResponse.json(
      { message: "خطا در ثبت دیدگاه." },
      { status: 500 }
    );
  }
}