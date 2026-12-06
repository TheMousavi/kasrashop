import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Product from "@/models/Product";
import Category from "@/models/Category";

// دریافت لیست محصولات
export async function GET(request) {
  try {
    await connectToDatabase();

    const { searchParams } = new URL(request.url);
    const category = searchParams.get("category");
    const search = searchParams.get("search");
    const onlyActive = searchParams.get("active");

    const filter = {};
    if (category) filter.category = category;
    if (onlyActive === "true") filter.isActive = true;
    if (search) {
      filter.title = { $regex: search.trim(), $options: "i" };
    }

    const products = await Product.find(filter)
      .populate("category", "name slug")
      .sort({ createdAt: -1 });

    return NextResponse.json({ products }, { status: 200 });
  } catch (error) {
    console.error("Get Products Error:", error);
    return NextResponse.json(
      { message: "خطا در دریافت لیست محصولات." },
      { status: 500 }
    );
  }
}

// ایجاد محصول جدید (فقط مدیر سایت)
export async function POST(request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session || session.user?.role !== "ADMIN") {
      return NextResponse.json(
        { message: "شما مجوز ثبت محصول را ندارید." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const {
      title,
      slug,
      description,
      price,
      discountPrice,
      stock,
      category,
      images,
      specifications,
      isFeatured,
      isActive,
    } = body;

    if (!title || !slug || price === undefined || !category) {
      return NextResponse.json(
        { message: "عنوان، نامک، قیمت و دسته‌بندی محصول الزامی هستند." },
        { status: 400 }
      );
    }

    const numericPrice = Number(price);
    const numericDiscount = Number(discountPrice || 0);
    const numericStock = Number(stock || 0);

    if (numericDiscount > 0 && numericDiscount >= numericPrice) {
      return NextResponse.json(
        { message: "قیمت با تخفیف باید کمتر از قیمت اصلی محصول باشد." },
        { status: 400 }
      );
    }

    await connectToDatabase();

    const normalizedSlug = slug
      .toLowerCase()
      .trim()
      .replace(/\s+/g, "-");

    const existingProduct = await Product.findOne({ slug: normalizedSlug });
    if (existingProduct) {
      return NextResponse.json(
        { message: "محصول دیگری با این نامک (Slug) ثبت شده است." },
        { status: 409 }
      );
    }

    const cleanImages = Array.isArray(images)
      ? images.map((img) => img.trim()).filter(Boolean)
      : [];

    const cleanSpecs = Array.isArray(specifications)
      ? specifications
          .filter((item) => item.key?.trim() && item.value?.trim())
          .map((item) => ({
            key: item.key.trim(),
            value: item.value.trim(),
          }))
      : [];

    const newProduct = await Product.create({
      title: title.trim(),
      slug: normalizedSlug,
      description: description ? description.trim() : "",
      price: numericPrice,
      discountPrice: numericDiscount,
      stock: numericStock,
      category,
      images: cleanImages,
      specifications: cleanSpecs,
      isFeatured: Boolean(isFeatured),
      isActive: isActive !== undefined ? Boolean(isActive) : true,
    });

    const populatedProduct = await Product.findById(newProduct._id).populate(
      "category",
      "name slug"
    );

    return NextResponse.json(
      {
        message: "محصول با موفقیت ثبت شد.",
        product: populatedProduct,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create Product Error:", error);
    return NextResponse.json(
      { message: "خطا در ثبت محصول جدید." },
      { status: 500 }
    );
  }
}