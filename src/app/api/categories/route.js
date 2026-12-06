import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Category from "@/models/Category";

// دریافت لیست تمام دسته‌بندی‌ها همراه با نام دسته مادر
export async function GET() {
  try {
    await connectToDatabase();
    const categories = await Category.find({})
      .populate("parent", "name slug")
      .sort({ createdAt: -1 });

    return NextResponse.json({ categories }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در دریافت دسته‌بندی‌ها از دیتابیس." },
      { status: 500 }
    );
  }
}

// ایجاد دسته‌بندی جدید (فقط مدیر سایت)
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "شما مجوز انجام این عملیات را ندارید." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const { name, slug, parent, description, image, isActive } = body;

    if (!name || !slug) {
      return NextResponse.json(
        { message: "نام و نامک (Slug) دسته‌بندی الزامی هستند." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const normalizedSlug = slug
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-");

    const existingCategory = await Category.findOne({ slug: normalizedSlug });
    if (existingCategory) {
      return NextResponse.json(
        { message: "دسته‌بندی دیگری با این نامک (Slug) وجود دارد." },
        { status: 409 }
      );
    }

    const newCategory = await Category.create({
      name: name.trim(),
      slug: normalizedSlug,
      parent: parent ? parent : null,
      description: description ? description.trim() : "",
      image: image ? image.trim() : "",
      isActive: isActive !== undefined ? isActive : true,
    });

    const populatedCategory = await Category.findById(newCategory._id).populate(
      "parent",
      "name slug"
    );

    return NextResponse.json(
      {
        message: "دسته‌بندی با موفقیت ایجاد شد.",
        category: populatedCategory,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create Category Error:", error);
    return NextResponse.json(
      { message: "خطا در ثبت دسته‌بندی جدید." },
      { status: 500 }
    );
  }
}