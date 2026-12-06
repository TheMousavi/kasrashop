"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";

export default function AddToCartButton({ product }) {
  const router = useRouter();
  const pathname = usePathname();
  const { status } = useSession();
  const { addToCart } = useCart() || {};

  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  if (!product) return null;

  const maxStock = typeof product.stock === "number" ? product.stock : 99;
  const isOutOfStock = typeof product.stock === "number" && product.stock <= 0;
  const returnUrl =
    pathname || `/products/${encodeURIComponent(product.slug || product._id)}`;

  const handleLoginRedirect = () => {
    router.push(`/login?callbackUrl=${encodeURIComponent(returnUrl)}`);
  };

  const handleAdd = () => {
    if (isOutOfStock) return;

    if (status !== "authenticated") {
      handleLoginRedirect();
      return;
    }

    if (typeof addToCart === "function") {
      addToCart(product, quantity);
      setAdded(true);
      setTimeout(() => setAdded(false), 2000);
    }
  };

  if (isOutOfStock) {
    return (
      <div className="space-y-2">
        <button
          type="button"
          disabled
          className="w-full py-3.5 rounded-2xl bg-gray-100 dark:bg-slate-800 text-gray-400 dark:text-slate-500 font-bold text-sm cursor-not-allowed"
        >
          ناموجود در انبار
        </button>
      </div>
    );
  }

  if (status === "loading") {
    return (
      <button
        type="button"
        disabled
        className="w-full py-3.5 rounded-2xl bg-gray-100 dark:bg-slate-800 text-gray-500 dark:text-slate-400 font-bold text-sm"
      >
        در حال بررسی وضعیت حساب...
      </button>
    );
  }

  // نمایش دکمه ورود برای کاربران لاگین‌نشده
  if (status !== "authenticated") {
    return (
      <div className="space-y-2.5">
        <button
          type="button"
          onClick={handleLoginRedirect}
          className="w-full py-3.5 px-6 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm transition cursor-pointer flex items-center justify-center gap-2 shadow-sm"
        >
          <svg
            className="w-5 h-5"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z"
            />
          </svg>
          <span>ورود به حساب کاربری برای خرید</span>
        </button>
        <p className="text-[11px] text-gray-500 dark:text-slate-400 text-center">
          برای افزودن کالا به سبد خرید و ثبت سفارش، ابتدا وارد حساب خود شوید.
        </p>
      </div>
    );
  }

  // نمایش انتخاب تعداد و افزودن به سبد خرید برای کاربران لاگین‌شده
  return (
    <div className="space-y-3">
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="flex items-center justify-between sm:justify-center rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 px-2 py-1.5">
          <button
            type="button"
            disabled={quantity >= maxStock}
            onClick={() => setQuantity((q) => Math.min(maxStock, q + 1))}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-40 font-extrabold cursor-pointer"
          >
            +
          </button>
          <span className="w-12 text-center font-extrabold text-sm text-gray-800 dark:text-white">
            {quantity.toLocaleString("fa-IR")}
          </span>
          <button
            type="button"
            disabled={quantity <= 1}
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-40 font-extrabold cursor-pointer"
          >
            −
          </button>
        </div>

        <button
          type="button"
          onClick={handleAdd}
          className={`flex-1 py-3.5 px-6 rounded-2xl font-bold text-sm transition cursor-pointer shadow-sm ${
            added
              ? "bg-emerald-600 text-white"
              : "bg-blue-600 hover:bg-blue-700 text-white"
          }`}
        >
          {added ? "به سبد خرید اضافه شد ✓" : "افزودن به سبد خرید"}
        </button>
      </div>

      {added && (
        <div className="flex items-center justify-between p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-xs">
          <span className="text-emerald-700 dark:text-emerald-300 font-medium">
            کالا با موفقیت در سبد خرید شما ثبت شد.
          </span>
          <Link
            href="/cart"
            className="font-extrabold text-emerald-700 dark:text-emerald-300 underline"
          >
            مشاهده سبد خرید ←
          </Link>
        </div>
      )}
    </div>
  );
}