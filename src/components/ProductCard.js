"use client";

import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";

export default function ProductCard({ product }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useSession();
  const cartContext = useCart() || {};
  const wishlistContext = useWishlist() || {};

  if (!product) return null;

  const productId = String(product._id || product.id || "");
  const href = `/products/${encodeURIComponent(product.slug || productId)}`;
  const image = Array.isArray(product.images) ? product.images[0] : "";
  const hasDiscount =
    product.discountPrice > 0 && product.discountPrice < product.price;
  const finalPrice = hasDiscount ? product.discountPrice : product.price;
  const discountPercent = hasDiscount
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;
  const isAvailable = Number(product.stock || 0) > 0;

  const wishlistIds = Array.isArray(wishlistContext.wishlistIds)
    ? wishlistContext.wishlistIds
    : [];
  const isWishlisted =
    status === "authenticated" && wishlistIds.includes(productId);

  const handleToggleWishlist = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/products")}`);
      return;
    }
    if (typeof wishlistContext.toggleWishlist === "function") {
      wishlistContext.toggleWishlist(productId);
    }
  };

  const handleAddToCart = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAvailable) return;
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/products")}`);
      return;
    }
    if (typeof cartContext.addToCart === "function") {
      cartContext.addToCart(product, 1);
    }
  };

  return (
    <div
      dir="rtl"
      className="group bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 shadow-xs hover:shadow-md transition-all duration-200 overflow-hidden flex flex-col justify-between text-start"
    >
      <div>
        {/* قاب تصویر فشرده با ارتفاع کمتر */}
        <div className="relative h-40 w-full bg-gray-50 dark:bg-slate-800/80 overflow-hidden">
          <Link href={href} className="block w-full h-full">
            {image ? (
              <img
                src={image}
                alt={product.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                بدون تصویر
              </div>
            )}
          </Link>

          {/* درصد تخفیف */}
          {hasDiscount && (
            <span className="absolute top-2.5 right-2.5 px-2 py-0.5 rounded-lg bg-rose-600 text-white text-[10px] font-extrabold shadow-xs">
              {discountPercent.toLocaleString("fa-IR")}٪
            </span>
          )}

          {/* دکمه علاقه‌مندی */}
          <button
            type="button"
            onClick={handleToggleWishlist}
            aria-label="علاقه‌مندی"
            className={`absolute top-2.5 left-2.5 w-8 h-8 rounded-xl flex items-center justify-center backdrop-blur-xs border transition cursor-pointer ${
              isWishlisted
                ? "bg-rose-50/90 border-rose-200 text-rose-600 dark:bg-rose-950/80 dark:border-rose-800 dark:text-rose-400"
                : "bg-white/85 border-gray-200/80 text-gray-500 hover:text-rose-600 dark:bg-slate-900/80 dark:border-slate-700 dark:text-slate-300"
            }`}
          >
            <svg
              className="w-4 h-4"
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

        {/* عنوان و دسته‌بندی فشرده */}
        <div className="p-3.5 pb-2 space-y-1">
          {product.category?.name && (
            <span className="block text-[10px] font-bold text-blue-600 dark:text-blue-400 truncate">
              {product.category.name}
            </span>
          )}

          <Link
            href={href}
            className="block font-extrabold text-xs sm:text-sm text-gray-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 line-clamp-1 transition"
          >
            {product.title}
          </Link>
        </div>
      </div>

      {/* قیمت و دکمه خرید در یک ردیف فشرده */}
      <div className="px-3.5 pb-3.5 pt-2 border-t border-gray-100 dark:border-slate-800/80 flex items-center justify-between gap-2">
        <div className="min-w-0">
          {hasDiscount && (
            <div className="text-[10px] text-gray-400 line-through leading-none mb-0.5">
              {product.price.toLocaleString("fa-IR")}
            </div>
          )}
          <div className="font-black text-xs sm:text-sm text-gray-900 dark:text-white truncate">
            {(finalPrice || 0).toLocaleString("fa-IR")}{" "}
            <span className="text-[10px] font-normal text-gray-500 dark:text-slate-400">
              تومان
            </span>
          </div>
        </div>

        {isAvailable ? (
          <button
            type="button"
            onClick={handleAddToCart}
            className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-[11px] font-bold shrink-0 transition cursor-pointer"
          >
            + سبد خرید
          </button>
        ) : (
          <span className="px-2.5 py-1 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-400 text-[10px] font-bold shrink-0">
            ناموجود
          </span>
        )}
      </div>
    </div>
  );
}