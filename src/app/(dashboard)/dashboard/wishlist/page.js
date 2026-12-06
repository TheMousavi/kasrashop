"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";

export default function UserWishlistPage() {
  const { wishlistIds } = useWishlist() || { wishlistIds: [] };
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/user/wishlist")
      .then(async (res) => {
        const text = await res.text();
        return text ? JSON.parse(text) : {};
      })
      .then((data) => {
        setProducts(data.products || []);
      })
      .finally(() => setLoading(false));
  }, []);

  const visibleProducts = products.filter((p) =>
    wishlistIds.includes(p._id.toString())
  );

  if (loading) {
    return (
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs text-sm text-gray-500 dark:text-slate-400">
        در حال بارگذاری لیست علاقه‌مندی‌های شما...
      </div>
    );
  }

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            لیست علاقه‌مندی‌های من
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            کالاهایی که برای بررسی یا خریدهای بعدی ذخیره کرده‌اید
          </p>
        </div>
        <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300">
          {visibleProducts.length.toLocaleString("fa-IR")} کالا
        </span>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="w-full bg-white dark:bg-slate-900 p-12 rounded-2xl border border-gray-100 dark:border-slate-800 text-center space-y-3 transition-colors">
          <p className="text-sm text-gray-500 dark:text-slate-400">
            لیست علاقه‌مندی‌های شما در حال حاضر خالی است.
          </p>
          <Link
            href="/products"
            className="inline-block text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
          >
            مشاهده محصولات فروشگاه ←
          </Link>
        </div>
      ) : (
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
          {visibleProducts.map((product) => (
            <ProductCard
              key={product._id.toString()}
              product={{
                ...product,
                _id: product._id.toString(),
              }}
            />
          ))}
        </div>
      )}
    </div>
  );
}