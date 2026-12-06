import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Category from "@/models/Category";

// ویرایش دسته‌بندی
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
    const { name, slug, parent, description, image, isActive } = body;

    if (!name || !slug) {
      return NextResponse.json(
        { message: "نام و نامک (Slug) الزامی هستند." },
        { status: 400 }
      );
    }

    if (parent && parent === id) {
      return NextResponse.json(
        { message: "یک دسته‌بندی نمی‌تواند زیرمجموعه خودش باشد." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const normalizedSlug = slug
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-");

    const duplicateSlug = await Category.findOne({
      slug: normalizedSlug,
      _id: { $ne: id },
    });

    if (duplicateSlug) {
      return NextResponse.json(
        { message: "این نامک (Slug) قبلاً برای دسته‌بندی دیگری ثبت شده است." },
        { status: 409 }
      );
    }

    const updatedCategory = await Category.findByIdAndUpdate(
      id,
      {
        name: name.trim(),
        slug: normalizedSlug,
        parent: parent ? parent : null,
        description: description ? description.trim() : "",
        image: image ? image.trim() : "",
        isActive: isActive !== undefined ? isActive : true,
      },
      { new: true, runValidators: true }
    ).populate("parent", "name slug");

    if (!updatedCategory) {
      return NextResponse.json(
        { message: "دسته‌بندی مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "دسته‌بندی با موفقیت به‌روزرسانی شد.",
        category: updatedCategory,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update Category Error:", error);
    return NextResponse.json(
      { message: "خطا در ویرایش دسته‌بندی." },
      { status: 500 }
    );
  }
}

// حذف دسته‌بندی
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

    // جلوگیری از حذف دسته‌ای که دارای زیردسته است
    const hasSubcategories = await Category.exists({ parent: id });
    if (hasSubcategories) {
      return NextResponse.json(
        {
          message:
            "این دسته‌بندی دارای زیرمجموعه است. ابتدا زیرمجموعه‌ها را حذف یا ویرایش کنید.",
        },
        { status: 400 }
      );
    }

    const deleted = await Category.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { message: "دسته‌بندی یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "دسته‌بندی با موفقیت حذف شد." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete Category Error:", error);
    return NextResponse.json(
      { message: "خطا در حذف دسته‌بندی." },
      { status: 500 }
    );
  }
}