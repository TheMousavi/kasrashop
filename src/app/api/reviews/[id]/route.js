import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Review from "@/models/Review";
import User from "@/models/User";
import Product from "@/models/Product";

const _userModel = User;
const _productModel = Product;

// تایید/لغو تایید دیدگاه و ثبت پاسخ مدیر
export async function PUT(request, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    const body = await request.json();
    const { isApproved, adminReply } = body;

    await connectToDatabase();

    const updateFields = {};
    if (typeof isApproved === "boolean") {
      updateFields.isApproved = isApproved;
    }
    if (adminReply !== undefined) {
      updateFields.adminReply = adminReply.trim();
    }

    const updatedReview = await Review.findByIdAndUpdate(id, updateFields, {
      new: true,
    })
      .populate("user", "name email")
      .populate("product", "title slug");

    if (!updatedReview) {
      return NextResponse.json(
        { message: "دیدگاه مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "تغییرات دیدگاه با موفقیت ذخیره شد.",
        review: updatedReview,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update Review Error:", error);
    return NextResponse.json(
      { message: "خطا در به‌روزرسانی دیدگاه." },
      { status: 500 }
    );
  }
}

// حذف دیدگاه
export async function DELETE(request, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "دسترسی غیرمجاز." },
        { status: 403 }
      );
    }

    const { id } = await context.params;
    await connectToDatabase();

    const deleted = await Review.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { message: "دیدگاه یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "دیدگاه با موفقیت حذف شد." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete Review Error:", error);
    return NextResponse.json(
      { message: "خطا در حذف دیدگاه." },
      { status: 500 }
    );
  }
}