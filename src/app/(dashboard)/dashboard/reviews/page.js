"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function UserReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/user/reviews")
      .then((res) => res.json())
      .then((data) => {
        setReviews(Array.isArray(data.reviews) ? data.reviews : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleDeleteReview = async (reviewId) => {
    if (!confirm("آیا از حذف این دیدگاه مطمئن هستید؟")) return;
    const res = await fetch(`/api/user/reviews?id=${reviewId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      setReviews((prev) => prev.filter((r) => r._id !== reviewId));
    }
  };

  const renderStatusBadge = (status) => {
    if (status === "APPROVED") {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
          منتشر شده ✓
        </span>
      );
    }
    if (status === "REJECTED") {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300">
          تایید نشده
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300">
        در انتظار تایید مدیریت
      </span>
    );
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-gray-100 dark:border-slate-800 text-center text-sm text-gray-500">
        در حال بارگذاری دیدگاه‌های شما...
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-white">
            دیدگاه‌ها و نظرات ثبت‌شده من
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            مشاهده وضعیت انتشار دیدگاه‌ها و پاسخ کارشناسان به نظرات شما روی محصولات
          </p>
        </div>

        <span className="px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-extrabold">
          {reviews.length.toLocaleString("fa-IR")} دیدگاه
        </span>
      </div>

      {reviews.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-gray-100 dark:border-slate-800 text-center space-y-3">
          <div className="text-3xl">💬</div>
          <h2 className="font-extrabold text-base text-gray-800 dark:text-white">
            هنوز دیدگاهی ثبت نکرده‌اید
          </h2>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
            پس از بررسی یا خرید محصولات فروشگاه، می‌توانید تجربه و نظر خود را ثبت کنید تا در این بخش نمایش داده شود.
          </p>
          <div className="pt-2">
            <Link
              href="/products"
              className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
            >
              مشاهده محصولات فروشگاه ←
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {reviews.map((rev) => (
            <div
              key={rev._id}
              className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-3"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-slate-800 pb-3">
                <div className="flex items-center gap-3">
                  {rev.product?.images?.[0] && (
                    <img
                      src={rev.product.images[0]}
                      alt={rev.product.title}
                      className="w-12 h-12 rounded-xl object-cover border border-gray-100 dark:border-slate-800"
                    />
                  )}
                  <div>
                    <Link
                      href={`/products/${rev.product?.slug || rev.product?._id}`}
                      className="font-extrabold text-sm text-gray-800 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition"
                    >
                      {rev.product?.title || "محصول فروشگاه"}
                    </Link>
                    <div className="flex items-center gap-1 text-amber-400 text-xs mt-1">
                      {"★".repeat(rev.rating || 5)}
                      <span className="text-gray-300 dark:text-slate-700">
                        {"★".repeat(5 - (rev.rating || 5))}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {renderStatusBadge(rev.status)}
                  <button
                    type="button"
                    onClick={() => handleDeleteReview(rev._id)}
                    className="px-3 py-1 rounded-xl bg-rose-50 hover:bg-rose-100 dark:bg-rose-950/50 text-rose-600 dark:text-rose-400 text-xs font-bold cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              </div>

              {rev.title && (
                <div className="font-bold text-xs sm:text-sm text-gray-800 dark:text-slate-100">
                  {rev.title}
                </div>
              )}

              <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
                {rev.comment}
              </p>

              {rev.adminReply && (
                <div className="p-3.5 rounded-2xl bg-blue-50/70 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900 text-xs space-y-1">
                  <div className="font-extrabold text-blue-700 dark:text-blue-300">
                    پاسخ پشتیبانی فروشگاه:
                  </div>
                  <p className="text-gray-700 dark:text-slate-200 leading-relaxed">
                    {rev.adminReply}
                  </p>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}