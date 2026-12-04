import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";
import Product from "@/models/Product";
import Category from "@/models/Category";

const _productModel = Product;
const _categoryModel = Category;

// دریافت لیست علاقه‌مندی‌های کاربر لاگین‌شده
export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { products: [], wishlistIds: [] },
        { status: 200 }
      );
    }

    await connectToDatabase();

    const user = await User.findById(session.user.id)
      .populate({
        path: "wishlist",
        match: { isActive: true },
        populate: { path: "category", select: "name slug" },
      })
      .lean();

    const validProducts = (user?.wishlist || []).filter(Boolean);
    const wishlistIds = validProducts.map((p) => p._id.toString());

    return NextResponse.json(
      {
        products: validProducts,
        wishlistIds,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Get Wishlist Error:", error);
    return NextResponse.json(
      { message: "خطا در دریافت لیست علاقه‌مندی‌ها." },
      { status: 500 }
    );
  }
}

// افزودن یا حذف محصول از لیست علاقه‌مندی‌ها (Toggle)
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return NextResponse.json(
        { message: "برای افزودن به علاقه‌مندی‌ها ابتدا وارد حساب خود شوید." },
        { status: 401 }
      );
    }

    const { productId } = await request.json();
    if (!productId) {
      return NextResponse.json(
        { message: "شناسه محصول ارسال نشده است." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const user = await User.findById(session.user.id).select("wishlist");
    if (!user) {
      return NextResponse.json({ message: "کاربر یافت نشد." }, { status: 404 });
    }

    const exists = user.wishlist.some((id) => id.toString() === productId);

    const updatedUser = await User.findByIdAndUpdate(
      session.user.id,
      exists
        ? { $pull: { wishlist: productId } }
        : { $addToSet: { wishlist: productId } },
      { new: true }
    ).select("wishlist");

    const wishlistIds = (updatedUser?.wishlist || []).map((id) => id.toString());

    return NextResponse.json(
      {
        message: exists
          ? "محصول از لیست علاقه‌مندی‌ها حذف شد."
          : "محصول به لیست علاقه‌مندی‌ها اضافه شد.",
        isWishlisted: !exists,
        wishlistIds,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Toggle Wishlist Error:", error);
    return NextResponse.json(
      { message: "خطا در به‌روزرسانی لیست علاقه‌مندی‌ها." },
      { status: 500 }
    );
  }
}

