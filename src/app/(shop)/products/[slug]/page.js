"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useParams, useRouter, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useWishlist } from "@/context/WishlistContext";
import AddToCartButton from "@/components/AddToCartButton";
import TrackProductView from "@/components/TrackProductView";
import StockNotifyButton from "@/components/StockNotifyButton";
async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

export default function ProductDetailsPage() {
  const params = useParams();
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useSession();
  const wishlistContext = useWishlist() || {};

  const slug = decodeURIComponent(params?.slug || "");
  const [product, setProduct] = useState(null);
  const [selectedImage, setSelectedImage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!slug) return;

    const loadProduct = async () => {
      try {
        const res = await fetch(`/api/products/${encodeURIComponent(slug)}`);
        const data = await parseSafeJson(res);
        let found = data.product || (data._id ? data : null);

        if (!found) {
          const allRes = await fetch("/api/products");
          const allData = await parseSafeJson(allRes);
          const list = Array.isArray(allData.products)
            ? allData.products
            : Array.isArray(allData)
            ? allData
            : [];
          found =
            list.find((p) => p.slug === slug || p._id === slug) || null;
        }

        setProduct(found);
        if (found?.images?.[0]) {
          setSelectedImage(found.images[0]);
        }
      } finally {
        setLoading(false);
      }
    };

    loadProduct();
  }, [slug]);

  if (loading) {
    return (
      <div
        dir="rtl"
        className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-12 text-center text-sm text-gray-500 dark:text-slate-400"
      >
        در حال بارگذاری اطلاعات محصول...
      </div>
    );
  }

  if (!product) {
    return (
      <div
        dir="rtl"
        className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-12 text-center space-y-4"
      >
        <h1 className="text-lg font-extrabold text-gray-800 dark:text-white">
          محصول مورد نظر یافت نشد
        </h1>
        <Link
          href="/products"
          className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
        >
          بازگشت به لیست محصولات ←
        </Link>
      </div>
    );
  }

  const productId = product._id?.toString() || product.id;
  const images = Array.isArray(product.images) ? product.images : [];
  const hasDiscount =
    product.discountPrice > 0 && product.discountPrice < product.price;
  const finalPrice = hasDiscount ? product.discountPrice : product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  const wishlistIds = Array.isArray(wishlistContext.wishlistIds)
    ? wishlistContext.wishlistIds
    : [];
  const isWishlisted =
    status === "authenticated" && wishlistIds.includes(productId);

  const handleWishlist = () => {
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/products")}`);
      return;
    }
    if (typeof wishlistContext.toggleWishlist === "function") {
      wishlistContext.toggleWishlist(productId);
    }
  };

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* ثبت خودکار بازدید محصول در مرورگر و حساب کاربری */}
      {productId && <TrackProductView productId={productId} />}

      {/* مسیر صفحه (Breadcrumb) */}
      <nav className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-slate-400">
        <Link href="/" className="hover:text-blue-600 dark:hover:text-blue-400">
          صفحه اصلی
        </Link>
        <span>/</span>
        <Link
          href="/products"
          className="hover:text-blue-600 dark:hover:text-blue-400"
        >
          محصولات
        </Link>
        {product.category?.name && (
          <>
            <span>/</span>
            <span className="text-gray-700 dark:text-slate-300">
              {product.category.name}
            </span>
          </>
        )}
      </nav>

      {/* باکس اصلی اطلاعات محصول */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs grid grid-cols-1 lg:grid-cols-12 gap-8 items-start transition-colors">
        {/* گالری تصاویر */}
        <div className="lg:col-span-5 space-y-3">
          <div className="aspect-square w-full rounded-2xl bg-gray-50 dark:bg-slate-800 border border-gray-100 dark:border-slate-700 overflow-hidden flex items-center justify-center">
            {selectedImage || images[0] ? (
              <img
                src={selectedImage || images[0]}
                alt={product.title}
                className="w-full h-full object-cover"
              />
            ) : (
              <span className="text-xs text-gray-400 dark:text-slate-500">
                تصویری ثبت نشده است
              </span>
            )}
          </div>

          {images.length > 1 && (
            <div className="flex items-center gap-2.5 overflow-x-auto pb-1">
              {images.map((img, idx) => (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setSelectedImage(img)}
                  className={`w-16 h-16 rounded-xl overflow-hidden border-2 shrink-0 cursor-pointer ${
                    (selectedImage || images[0]) === img
                      ? "border-blue-600"
                      : "border-transparent opacity-70 hover:opacity-100"
                  }`}
                >
                  <img
                    src={img}
                    alt={`${product.title} ${idx + 1}`}
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* جزئیات، قیمت و دکمه خرید */}
        <div className="lg:col-span-7 space-y-6">
          <div className="flex items-start justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-4">
            <div className="space-y-2">
              {product.category?.name && (
                <span className="inline-block px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-bold">
                  {product.category.name}
                </span>
              )}
              <h1 className="text-xl sm:text-2xl font-extrabold text-gray-800 dark:text-white leading-snug">
                {product.title}
              </h1>
            </div>

            <button
              type="button"
              onClick={handleWishlist}
              title={
                status === "authenticated"
                  ? "افزودن به علاقه‌مندی‌ها"
                  : "برای ذخیره کالا وارد شوید"
              }
              className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 transition cursor-pointer ${
                isWishlisted
                  ? "bg-rose-50 border-rose-200 text-rose-600 dark:bg-rose-950/60 dark:border-rose-800 dark:text-rose-400"
                  : "bg-gray-50 border-gray-200 text-gray-500 hover:text-rose-600 dark:bg-slate-800 dark:border-slate-700 dark:text-slate-300"
              }`}
            >
              <svg
                className="w-5 h-5"
                fill={isWishlisted ? "currentColor" : "none"}
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                />
              </svg>
            </button>
          </div>

          {/* وضعیت موجودی */}
          <div className="flex flex-wrap items-center gap-3 text-xs">
            <span
              className={`px-3 py-1 rounded-full font-bold ${
                product.stock > 0
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                  : "bg-red-50 text-red-600 dark:bg-red-950/60 dark:text-red-300"
              }`}
            >
              {product.stock > 0
                ? `موجود در انبار (${product.stock.toLocaleString("fa-IR")} عدد)`
                : "ناموجود"}
            </span>
            <span className="text-gray-400 dark:text-slate-400">
              ضمانت اصالت و سلامت فیزیکی کالا
            </span>
          </div>

          {/* قیمت */}
          <div className="p-5 rounded-2xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-4">
            <span className="text-xs sm:text-sm font-medium text-gray-600 dark:text-slate-300">
              قیمت مصرف‌کننده:
            </span>

            <div className="flex items-center gap-3">
              {hasDiscount && (
                <>
                  <span className="px-2 py-0.5 rounded-md bg-rose-600 text-white text-xs font-extrabold">
                    {discountPercent.toLocaleString("fa-IR")}٪
                  </span>
                  <span className="text-sm text-gray-400 dark:text-slate-500 line-through">
                    {product.price.toLocaleString("fa-IR")}
                  </span>
                </>
              )}

              <span className="text-xl sm:text-2xl font-extrabold text-blue-600 dark:text-blue-400">
                {(finalPrice || 0).toLocaleString("fa-IR")}{" "}
                <span className="text-xs font-normal text-gray-500 dark:text-slate-400">
                  تومان
                </span>
              </span>
            </div>
          </div>

          {/* دکمه خرید (محدودشده برای مهمان‌ها) */}
          <AddToCartButton product={product} />
          {Number(product.stock || 0) <= 0 && <StockNotifyButton productId={productId} />}
          {/* توضیحات محصول */}
          {product.description && (
            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-2">
              <h2 className="font-bold text-sm text-gray-800 dark:text-white">
                معرفی و توضیحات کالا
              </h2>
              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                {product.description}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* جدول مشخصات فنی */}
      {Array.isArray(product.specifications) &&
        product.specifications.length > 0 && (
          <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
            <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
              مشخصات فنی محصول
            </h2>

            <div className="divide-y divide-gray-100 dark:divide-slate-800 text-xs sm:text-sm">
              {product.specifications.map((spec, idx) => (
                <div
                  key={idx}
                  className="py-3 first:pt-0 last:pb-0 grid grid-cols-1 sm:grid-cols-3 gap-2"
                >
                  <span className="font-medium text-gray-500 dark:text-slate-400">
                    {spec.key}
                  </span>
                  <span className="sm:col-span-2 font-bold text-gray-800 dark:text-slate-100">
                    {spec.value}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
    </div>
  );
}