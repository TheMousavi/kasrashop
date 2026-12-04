"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import ProductCard from "@/components/ProductCard";
import { useWishlist } from "@/context/WishlistContext";

export default function UserWishlistPage() {
  const { wishlistIds } = useWishlist();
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

  // همگام‌سازی آنی لیست در صورت برداشتن تیک قلب از روی کارت محصول
  const visibleProducts = products.filter((p) =>
    wishlistIds.includes(p._id.toString())
  );

  if (loading) {
    return (
      <div className="w-full bg-white p-6 rounded-2xl shadow-sm text-sm text-gray-500">
        در حال بارگذاری لیست علاقه‌مندی‌های شما...
      </div>
    );
  }

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="w-full bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">لیست علاقه‌مندی‌های من</h1>
          <p className="text-sm text-gray-500 mt-1">
            کالاهایی که برای بررسی یا خریدهای بعدی ذخیره کرده‌اید
          </p>
        </div>
        <span className="text-xs font-medium px-3.5 py-1.5 rounded-full bg-red-50 text-red-600">
          {visibleProducts.length.toLocaleString("fa-IR")} کالا
        </span>
      </div>

      {visibleProducts.length === 0 ? (
        <div className="w-full bg-white p-12 rounded-2xl border border-gray-100 text-center space-y-3">
          <p className="text-sm text-gray-500">
            لیست علاقه‌مندی‌های شما در حال حاضر خالی است.
          </p>
          <Link
            href="/products"
            className="inline-block text-xs font-medium text-blue-600 hover:underline"
          >
            مشاهده محصولات فروشگاه ←
          </Link>
        </div>
      ) : (
        <div className="w-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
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