import Link from "next/link";
import { notFound } from "next/navigation";
import { connectToDatabase } from "@/lib/mongodb";
import Product from "@/models/Product";
import Category from "@/models/Category";
import ProductGallery from "@/components/ProductGallery";
import AddToCartButton from "@/components/AddToCartButton";
import ProductReviews from "@/components/ProductReviews";
import WishlistButton from "@/components/WishlistButton";


export async function generateMetadata({ params }) {
  const resolvedParams = await params;
  const decodedSlug = decodeURIComponent(resolvedParams.slug);

  await connectToDatabase();
  const product = await Product.findOne({
    slug: decodedSlug,
    isActive: true,
  })
    .populate("category", "name")
    .lean();

  if (!product) {
    return {
      title: "محصول یافت نشد",
    };
  }

  const description = product.description
    ? product.description.slice(0, 160)
    : `خرید آنلاین ${product.title} با بهترین قیمت و مشخصات فنی کامل`;

  return {
    title: product.title,
    description,
    openGraph: {
      title: product.title,
      description,
      type: "website",
      images: product.images?.[0] ? [{ url: product.images[0] }] : [],
    },
  };
}
const _categoryModel = Category;

export default async function SingleProductPage({ params }) {
  const resolvedParams = await params;
  const decodedSlug = decodeURIComponent(resolvedParams.slug);

  await connectToDatabase();

  const product = await Product.findOne({
    slug: decodedSlug,
    isActive: true,
  })
    .populate("category", "name slug")
    .lean();

  if (!product) {
    notFound();
  }

  const hasDiscount =
    product.discountPrice > 0 && product.discountPrice < product.price;

  return (
    <div dir="rtl" className="w-full space-y-8 text-start">
      {/* مسیر راهنما (Breadcrumb) */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-gray-500">
        <Link href="/" className="hover:text-blue-600">
          فروشگاه KasraShop
        </Link>
        <span>/</span>
        <Link href="/products" className="hover:text-blue-600">
          محصولات
        </Link>
        {product.category && (
          <>
            <span>/</span>
            <Link
              href={`/products?category=${product.category.slug}`}
              className="hover:text-blue-600"
            >
              {product.category.name}
            </Link>
          </>
        )}
        <span>/</span>
        <span className="text-gray-800 font-medium">{product.title}</span>
      </nav>

      {/* باکس اصلی معرفی کالا */}
      <div className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ستون راست (۵ ستون): گالری تصاویر */}
        <div className="lg:col-span-5">
          <ProductGallery images={product.images || []} title={product.title} />
        </div>

        {/* ستون چپ (۷ ستون): مشخصات، قیمت و دکمه خرید */}
        <div className="lg:col-span-7 space-y-6">
          <div className="space-y-2 border-b border-gray-100 pb-4">
            {product.category && (
              <Link
                href={`/products?category=${product.category.slug}`}
                className="inline-block text-xs font-medium px-3 py-1 rounded-full bg-blue-50 text-blue-600"
              >
                {product.category.name}
              </Link>
            )}
            <h1 className="text-xl md:text-2xl font-extrabold text-gray-900 leading-snug">
              {product.title}
            </h1>
          </div>

          {/* خلاصه ویژگی‌های کلیدی */}
          {product.specifications && product.specifications.length > 0 && (
            <div className="space-y-2.5">
              <h2 className="text-sm font-bold text-gray-800">ویژگی‌های محصول:</h2>
              <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {product.specifications.slice(0, 6).map((spec, index) => (
                  <li
                    key={index}
                    className="bg-gray-50 px-3.5 py-2 rounded-xl text-xs flex items-center justify-between gap-2"
                  >
                    <span className="text-gray-500">{spec.key}:</span>
                    <span className="font-semibold text-gray-800">{spec.value}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* باکس قیمت و وضعیت موجودی */}
          <div className="bg-gray-50 p-5 rounded-2xl border border-gray-200/70 flex flex-wrap items-center justify-between gap-4">
            <div>
              {product.stock > 0 ? (
                <span className="text-xs font-medium text-green-700 bg-green-100 px-3 py-1 rounded-full">
                  موجود در انبار ({product.stock.toLocaleString("fa-IR")} عدد)
                </span>
              ) : (
                <span className="text-xs font-medium text-red-600 bg-red-100 px-3 py-1 rounded-full">
                  ناموجود در انبار
                </span>
              )}
            </div>

            <div className="text-end">
              {hasDiscount ? (
                <div className="space-y-1">
                  <div className="text-sm text-gray-400 line-through">
                    {product.price.toLocaleString("fa-IR")} تومان
                  </div>
                  <div className="text-2xl font-extrabold text-gray-900">
                    {product.discountPrice.toLocaleString("fa-IR")}{" "}
                    <span className="text-sm font-normal text-gray-600">تومان</span>
                  </div>
                </div>
              ) : (
                <div className="text-2xl font-extrabold text-gray-900">
                  {product.price.toLocaleString("fa-IR")}{" "}
                  <span className="text-sm font-normal text-gray-600">تومان</span>
                </div>
              )}
            </div>
          </div>

          {/* دکمه افزودن به سبد خرید */}
          <div>
            <div>
            <AddToCartButton
              product={{
                _id: product._id.toString(),
                title: product.title,
                slug: product.slug,
                price: product.price,
                discountPrice: product.discountPrice || 0,
                stock: product.stock,
                image: product.images?.[0] || "",
              }}
            />
            <WishlistButton productId={product._id.toString()} variant="full" />
          </div>

          </div>
        </div>
      </div>

      {/* توضیحات تکمیلی و جدول کامل مشخصات فنی */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {product.description && (
          <div className="lg:col-span-7 bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-3">
            <h2 className="font-bold text-lg text-gray-800 border-b pb-3">
              نقد و بررسی اجمالی
            </h2>
            <p className="text-sm text-gray-600 leading-8 whitespace-pre-line">
              {product.description}
            </p>
          </div>
        )}

        {product.specifications && product.specifications.length > 0 && (
          <div
            className={`${
              product.description ? "lg:col-span-5" : "lg:col-span-12"
            } bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-3`}
          >
            <h2 className="font-bold text-lg text-gray-800 border-b pb-3">
              مشخصات فنی کامل
            </h2>
            <div className="divide-y divide-gray-100 text-sm">
              {product.specifications.map((spec, idx) => (
                <div key={idx} className="py-3 flex items-center justify-between gap-4">
                  <span className="text-gray-500">{spec.key}</span>
                  <span className="font-semibold text-gray-800">{spec.value}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
      {/* بخش نظرات و امتیاز کاربران */}
<ProductReviews productId={product._id.toString()} />
    </div>
  );
}