import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import User from "@/models/User";

// تغییر نقش (USER / ADMIN) یا وضعیت مسدودیت کاربر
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

    if (session.user.id === id) {
      return NextResponse.json(
        { message: "امکان تغییر نقش یا مسدود کردن حساب کاربری خودتان وجود ندارد." },
        { status: 400 }
      );
    }

    const body = await request.json();
    const updateFields = {};

    if (body.role !== undefined) {
      if (!["USER", "ADMIN"].includes(body.role)) {
        return NextResponse.json(
          { message: "نقش انتخاب‌شده معتبر نیست." },
          { status: 400 }
        );
      }
      updateFields.role = body.role;
    }

    if (typeof body.isBlocked === "boolean") {
      updateFields.isBlocked = body.isBlocked;
    }

    await connectToDatabase();

    const updatedUser = await User.findByIdAndUpdate(id, updateFields, {
      new: true,
      runValidators: true,
    }).select("-password");

    if (!updatedUser) {
      return NextResponse.json(
        { message: "کاربر مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: `اطلاعات حساب «${updatedUser.name}» با موفقیت به‌روزرسانی شد.`,
        user: updatedUser,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update User Error:", error);
    return NextResponse.json(
      { message: "خطا در به‌روزرسانی وضعیت کاربر." },
      { status: 500 }
    );
  }
}

// حذف حساب کاربری (فقط مدیر)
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

    if (session.user.id === id) {
      return NextResponse.json(
        { message: "امکان حذف حساب کاربری خودتان وجود ندارد." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const deleted = await User.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { message: "کاربر مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: `حساب کاربری «${deleted.name}» با موفقیت حذف شد.` },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete User Error:", error);
    return NextResponse.json(
      { message: "خطا در حذف حساب کاربری." },
      { status: 500 }
    );
  }
}