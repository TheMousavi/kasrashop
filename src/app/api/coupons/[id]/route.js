import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Coupon from "@/models/Coupon";

// تغییر وضعیت فعال/غیرفعال کد تخفیف
export async function PUT(request, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "دسترسی غیرمجاز." }, { status: 403 });
    }

    const { id } = await context.params;
    const body = await request.json();

    await connectToDatabase();
    const updated = await Coupon.findByIdAndUpdate(
      id,
      { isActive: Boolean(body.isActive) },
      { new: true }
    );

    if (!updated) {
      return NextResponse.json({ message: "کد تخفیف یافت نشد." }, { status: 404 });
    }

    return NextResponse.json(
      { message: "وضعیت کد تخفیف به‌روزرسانی شد.", coupon: updated },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در ویرایش کد تخفیف." },
      { status: 500 }
    );
  }
}

// حذف کد تخفیف
export async function DELETE(request, context) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json({ message: "دسترسی غیرمجاز." }, { status: 403 });
    }

    const { id } = await context.params;
    await connectToDatabase();

    const deleted = await Coupon.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json({ message: "کد تخفیف یافت نشد." }, { status: 404 });
    }

    return NextResponse.json(
      { message: "کد تخفیف با موفقیت حذف شد." },
      { status: 200 }
    );
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در حذف کد تخفیف." },
      { status: 500 }
    );
  }
}