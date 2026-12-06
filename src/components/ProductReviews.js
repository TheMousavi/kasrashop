"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";

export default function ProductReviews({ productId }) {
  const { data: session } = useSession();
  const [reviews, setReviews] = useState([]);
  const [stats, setStats] = useState({ totalReviews: 0, averageRating: 0 });
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  useEffect(() => {
    fetch(`/api/reviews?productId=${productId}`)
      .then((res) => res.json())
      .then((data) => {
        setReviews(data.reviews || []);
        setStats({
          totalReviews: data.totalReviews || 0,
          averageRating: data.averageRating || 0,
        });
      })
      .finally(() => setLoading(false));
  }, [productId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating,
          title,
          comment,
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در ثبت دیدگاه.",
        });
      } else {
        setMessage({ type: "success", text: data.message });
        setTitle("");
        setComment("");
        setRating(5);
      }
    } catch (error) {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      dir="rtl"
      className="bg-white p-6 md:p-8 rounded-3xl border border-gray-100 shadow-sm space-y-6 text-start"
    >
      {/* هدر بخش دیدگاه‌ها و میانگین امتیاز */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-4">
        <div>
          <h2 className="text-lg md:text-xl font-bold text-gray-800">
            دیدگاه‌ها و امتیاز کاربران
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            تجربه خریداران و کاربران درباره این محصول
          </p>
        </div>

        <div className="flex items-center gap-3 bg-amber-50/80 border border-amber-200/70 px-4 py-2 rounded-2xl">
          <span className="text-amber-500 text-xl">★</span>
          <div className="text-xs">
            <span className="font-extrabold text-base text-gray-900">
              {stats.averageRating.toLocaleString("fa-IR")}
            </span>{" "}
            <span className="text-gray-500">از ۵</span>
            <span className="text-gray-400 ms-2">
              ({stats.totalReviews.toLocaleString("fa-IR")} دیدگاه)
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* ستون راست (۵ ستون): فرم ارسال دیدگاه */}
        <div className="lg:col-span-5 bg-gray-50 p-5 rounded-2xl border border-gray-200/70 space-y-4">
          <h3 className="font-bold text-sm text-gray-800">
            شما هم درباره این کالا دیدگاه بنویسید
          </h3>

          {message.text && (
            <div
              className={`p-3 rounded-xl text-xs border leading-relaxed ${
                message.type === "success"
                  ? "bg-green-50 border-green-200 text-green-700"
                  : "bg-red-50 border-red-200 text-red-600"
              }`}
            >
              {message.text}
            </div>
          )}

          {!session ? (
            <div className="space-y-3 py-2">
              <p className="text-xs text-gray-600 leading-relaxed">
                برای ثبت دیدگاه و امتیازدهی به این محصول، لازم است وارد حساب کاربری خود شوید.
              </p>
              <Link
                href="/login"
                className="inline-block px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl transition"
              >
                ورود به حساب کاربری
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-3.5">
              {/* انتخاب امتیاز ستاره‌ای */}
              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1.5">
                  امتیاز شما به این محصول:
                </label>
                <div className="flex items-center gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setRating(star)}
                      onMouseEnter={() => setHoverRating(star)}
                      onMouseLeave={() => setHoverRating(0)}
                      className={`text-2xl transition cursor-pointer ${
                        star <= (hoverRating || rating)
                          ? "text-amber-400 scale-110"
                          : "text-gray-300"
                      }`}
                    >
                      ★
                    </button>
                  ))}
                  <span className="text-xs text-gray-500 ms-2">
                    ({rating.toLocaleString("fa-IR")} از ۵)
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  عنوان دیدگاه (اختیاری)
                </label>
                <input
                  type="text"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: کیفیت ساخت عالی و ارزش خرید بالا"
                  className="w-full px-3.5 py-2 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 mb-1">
                  متن دیدگاه شما
                </label>
                <textarea
                  rows={4}
                  required
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="نقاط قوت، ضعف یا تجربه استفاده خود را بنویسید..."
                  className="w-full px-3.5 py-2 bg-white border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs font-bold rounded-xl transition cursor-pointer"
              >
                {submitting ? "در حال ثبت دیدگاه..." : "ثبت دیدگاه"}
              </button>
            </form>
          )}
        </div>

        {/* ستون چپ (۷ ستون): لیست دیدگاه‌های تاییدشده */}
        <div className="lg:col-span-7 space-y-4">
          {loading ? (
            <p className="text-xs text-gray-500 py-6 text-center">
              در حال بارگذاری دیدگاه‌ها...
            </p>
          ) : reviews.length === 0 ? (
            <div className="border border-dashed border-gray-200 rounded-2xl p-8 text-center text-gray-400 text-xs">
              هنوز دیدگاهی برای این محصول ثبت نشده است. اولین نفر باشید!
            </div>
          ) : (
            <div className="space-y-4">
              {reviews.map((rev) => (
                <div
                  key={rev._id}
                  className="p-5 rounded-2xl border border-gray-100 bg-gray-50/50 space-y-3"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-gray-800">
                        {rev.user?.name || "کاربر KasraShop"}
                      </span>
                      {rev.isVerifiedBuyer && (
                        <span className="text-[11px] bg-green-100 text-green-700 font-medium px-2 py-0.5 rounded-full">
                          ✓ خریدار محصول
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-3">
                      <span className="text-amber-400 text-sm tracking-tight">
                        {"★".repeat(rev.rating)}
                        <span className="text-gray-300">
                          {"★".repeat(5 - rev.rating)}
                        </span>
                      </span>
                      <span className="text-[11px] text-gray-400">
                        {new Date(rev.createdAt).toLocaleDateString("fa-IR")}
                      </span>
                    </div>
                  </div>

                  {rev.title && (
                    <h4 className="font-bold text-sm text-gray-900">
                      {rev.title}
                    </h4>
                  )}

                  <p className="text-xs text-gray-600 leading-6 whitespace-pre-line">
                    {rev.comment}
                  </p>

                  {/* پاسخ مدیر فروشگاه */}
                  {rev.adminReply && (
                    <div className="mt-3 ms-4 p-3.5 rounded-xl bg-blue-50/70 border-s-4 border-blue-600 space-y-1">
                      <span className="text-[11px] font-bold text-blue-700 block">
                        پاسخ پشتیبانی KasraShop:
                      </span>
                      <p className="text-xs text-gray-700 leading-relaxed">
                        {rev.adminReply}
                      </p>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}