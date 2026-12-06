import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";
import { connectToDatabase } from "@/lib/mongodb";
import Product from "@/models/Product";

// دریافت جزئیات یک محصول
export async function GET(request, context) {
  try {
    const { id } = await context.params;
    await connectToDatabase();

    const product = await Product.findById(id).populate("category", "name slug");
    if (!product) {
      return NextResponse.json(
        { message: "محصول مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json({ product }, { status: 200 });
  } catch (error) {
    return NextResponse.json(
      { message: "خطا در دریافت اطلاعات محصول." },
      { status: 500 }
    );
  }
}

// ویرایش محصول (فقط مدیر سایت)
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
        { message: "عنوان، نامک، قیمت و دسته‌بندی الزامی هستند." },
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

    const duplicateSlug = await Product.findOne({
      slug: normalizedSlug,
      _id: { $ne: id },
    });

    if (duplicateSlug) {
      return NextResponse.json(
        { message: "این نامک (Slug) برای محصول دیگری استفاده شده است." },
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

    const updatedProduct = await Product.findByIdAndUpdate(
      id,
      {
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
      },
      { new: true, runValidators: true }
    ).populate("category", "name slug");

    if (!updatedProduct) {
      return NextResponse.json(
        { message: "محصول مورد نظر یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        message: "محصول با موفقیت به‌روزرسانی شد.",
        product: updatedProduct,
      },
      { status: 200 }
    );
  } catch (error) {
    console.error("Update Product Error:", error);
    return NextResponse.json(
      { message: "خطا در ویرایش محصول." },
      { status: 500 }
    );
  }
}

// حذف محصول (فقط مدیر سایت)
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

    const deleted = await Product.findByIdAndDelete(id);
    if (!deleted) {
      return NextResponse.json(
        { message: "محصول یافت نشد." },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { message: "محصول با موفقیت حذف شد." },
      { status: 200 }
    );
  } catch (error) {
    console.error("Delete Product Error:", error);
    return NextResponse.json(
      { message: "خطا در حذف محصول." },
      { status: 500 }
    );
  }
}