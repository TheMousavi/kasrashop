"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const STORAGE_KEY = "kasrashop_recent_views";

export default function RecentViewsPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadAndSyncRecentViews() {
      try {
        // همگام‌سازی بازدیدهای ذخیره‌شده در مرورگر با حساب کاربری
        const rawLocal = localStorage.getItem(STORAGE_KEY);
        const localIds = rawLocal ? JSON.parse(rawLocal) : [];

        if (Array.isArray(localIds) && localIds.length > 0) {
          await fetch("/api/user/recent-views", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ productIds: localIds }),
          }).catch(() => {});
        }

        const res = await fetch("/api/user/recent-views", {
          cache: "no-store",
        });
        const data = await res.json();
        setItems(Array.isArray(data.items) ? data.items : []);
      } finally {
        setLoading(false);
      }
    }

    loadAndSyncRecentViews();
  }, []);

  const handleClearHistory = async () => {
    if (!confirm("تاریخچه بازدیدهای اخیر پاک شود؟")) return;
    const res = await fetch("/api/user/recent-views", { method: "DELETE" });
    if (res.ok) {
      setItems([]);
      localStorage.removeItem(STORAGE_KEY);
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-gray-100 dark:border-slate-800 text-center text-sm text-gray-500">
        در حال بارگذاری تاریخچه بازدیدهای اخیر...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-white">
            بازدیدهای اخیر من
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            آخرین محصولاتی که در فروشگاه مشاهده کرده‌اید برای دسترسی سریع‌تر
          </p>
        </div>

        {items.length > 0 && (
          <button
            type="button"
            onClick={handleClearHistory}
            className="px-4 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold transition cursor-pointer"
          >
            پاک کردن تاریخچه بازدیدها
          </button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-gray-100 dark:border-slate-800 text-center space-y-3">
          <div className="text-3xl">👁️</div>
          <h2 className="font-extrabold text-base text-gray-800 dark:text-white">
            لیست بازدیدهای اخیر شما خالی است
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
            با مشاهده صفحه هر یک از محصولات فروشگاه، آن کالا به صورت خودکار در این بخش ذخیره می‌شود.
          </p>
          <div className="pt-2">
            <Link
              href="/products"
              className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
            >
              گشت‌وگذار در محصولات ←
            </Link>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {items.map((entry) => {
            const product = entry.product;
            if (!product) return null;
            const finalPrice =
              product.discountPrice > 0 ? product.discountPrice : product.price;

            return (
              <div
                key={entry._id || product._id}
                className="bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 overflow-hidden shadow-xs flex flex-col justify-between"
              >
                <div>
                  <div className="aspect-video bg-gray-50 dark:bg-slate-800 overflow-hidden">
                    {product.images?.[0] ? (
                      <img
                        src={product.images[0]}
                        alt={product.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-xs text-gray-400">
                        بدون تصویر
                      </div>
                    )}
                  </div>

                  <div className="p-4 space-y-2">
                    <Link
                      href={`/products/${product.slug || product._id}`}
                      className="font-extrabold text-sm text-gray-800 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 line-clamp-1 block"
                    >
                      {product.title}
                    </Link>

                    <div className="flex items-center justify-between text-xs">
                      <span className="font-black text-blue-600 dark:text-blue-400">
                        {(finalPrice || 0).toLocaleString("fa-IR")} تومان
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                          product.stock > 0
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-gray-100 text-gray-500 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {product.stock > 0 ? "موجود در انبار" : "ناموجود"}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="px-4 pb-4">
                  <Link
                    href={`/products/${product.slug || product._id}`}
                    className="block w-full py-2.5 text-center rounded-xl bg-gray-100 hover:bg-blue-600 text-gray-800 hover:text-white dark:bg-slate-800 dark:hover:bg-blue-600 dark:text-slate-200 text-xs font-bold transition"
                  >
                    مشاهده مجدد محصول ←
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}