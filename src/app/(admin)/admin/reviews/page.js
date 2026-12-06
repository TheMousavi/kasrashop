"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [replyTexts, setReplyTexts] = useState({});
  const [processingId, setProcessingId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const fetchReviews = async () => {
    try {
      const res = await fetch("/api/reviews");
      const data = await res.json();
      if (res.ok) {
        const list = data.reviews || [];
        setReviews(list);
        const initialReplies = {};
        list.forEach((r) => {
          initialReplies[r._id] = r.adminReply || "";
        });
        setReplyTexts(initialReplies);
      }
    } catch (error) {
      setMessage({ type: "error", text: "خطا در دریافت دیدگاه‌ها." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReviews();
  }, []);

  const handleToggleApprove = async (review) => {
    setProcessingId(review._id);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`/api/reviews/${review._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isApproved: !review.isApproved }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.message });
      } else {
        setMessage({ type: "success", text: data.message });
        setReviews((prev) =>
          prev.map((item) => (item._id === review._id ? data.review : item))
        );
      }
    } catch (error) {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setProcessingId(null);
    }
  };

  const handleSaveReply = async (reviewId) => {
    setProcessingId(reviewId);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`/api/reviews/${reviewId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adminReply: replyTexts[reviewId] || "",
          isApproved: true,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.message });
      } else {
        setMessage({
          type: "success",
          text: "پاسخ مدیر ثبت و دیدگاه تایید شد.",
        });
        setReviews((prev) =>
          prev.map((item) => (item._id === reviewId ? data.review : item))
        );
      }
    } catch (error) {
      setMessage({ type: "error", text: "خطا در ثبت پاسخ." });
    } finally {
      setProcessingId(null);
    }
  };

  const handleDelete = async (reviewId) => {
    if (!window.confirm("آیا از حذف دائمی این دیدگاه مطمئن هستید؟")) return;

    setProcessingId(reviewId);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`/api/reviews/${reviewId}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (!res.ok) {
        setMessage({ type: "error", text: data.message });
      } else {
        setMessage({ type: "success", text: data.message });
        setReviews((prev) => prev.filter((item) => item._id !== reviewId));
      }
    } catch (error) {
      setMessage({ type: "error", text: "خطا در حذف دیدگاه." });
    } finally {
      setProcessingId(null);
    }
  };

  const pendingCount = reviews.filter((r) => !r.isApproved).length;

  const filteredReviews = reviews.filter((r) => {
    if (filterStatus === "PENDING") return !r.isApproved;
    if (filterStatus === "APPROVED") return r.isApproved;
    return true;
  });

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* هدر تمام‌عرض */}
      <div className="w-full bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">
            مدیریت نظرات و امتیازات کاربران
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            بررسی دیدگاه‌های مشتریان، تایید نمایش در سایت و ثبت پاسخ پشتیبانی
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setFilterStatus("ALL")}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
              filterStatus === "ALL"
                ? "bg-slate-900 text-white"
                : "bg-gray-100 text-gray-600 hover:bg-gray-200"
            }`}
          >
            همه ({reviews.length.toLocaleString("fa-IR")})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("PENDING")}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
              filterStatus === "PENDING"
                ? "bg-amber-600 text-white"
                : "bg-amber-50 text-amber-700 hover:bg-amber-100"
            }`}
          >
            در انتظار تایید ({pendingCount.toLocaleString("fa-IR")})
          </button>
          <button
            type="button"
            onClick={() => setFilterStatus("APPROVED")}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium transition cursor-pointer ${
              filterStatus === "APPROVED"
                ? "bg-green-600 text-white"
                : "bg-green-50 text-green-700 hover:bg-green-100"
            }`}
          >
            تایید شده ({(reviews.length - pendingCount).toLocaleString("fa-IR")})
          </button>
        </div>
      </div>

      {message.text && (
        <div
          className={`w-full p-4 rounded-xl text-sm border ${
            message.type === "success"
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-red-50 border-red-200 text-red-600"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* لیست کارت‌های دیدگاه‌ها */}
      {loading ? (
        <div className="w-full bg-white p-8 rounded-2xl text-center text-sm text-gray-500">
          در حال بارگذاری دیدگاه‌ها...
        </div>
      ) : filteredReviews.length === 0 ? (
        <div className="w-full bg-white p-12 rounded-2xl border border-gray-100 text-center text-sm text-gray-400">
          دیدگاهی در این بخش وجود ندارد.
        </div>
      ) : (
        <div className="w-full space-y-4">
          {filteredReviews.map((review) => (
            <div
              key={review._id}
              className="w-full bg-white p-6 rounded-2xl border border-gray-100 shadow-sm space-y-4"
            >
              {/* ردیف بالای کارت: مشخصات کاربر، محصول و دکمه‌های وضعیت */}
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 pb-3">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-gray-800">
                      {review.user?.name || "کاربر"}
                    </span>
                    <span className="text-gray-400">({review.user?.email})</span>
                    {review.isVerifiedBuyer && (
                      <span className="px-2 py-0.5 rounded-full bg-green-50 text-green-700 text-[11px] font-medium">
                        خریدار محصول
                      </span>
                    )}
                    <span className="text-amber-400 text-sm">
                      {"★".repeat(review.rating)}
                      <span className="text-gray-200">
                        {"★".repeat(5 - review.rating)}
                      </span>
                    </span>
                  </div>

                  {review.product && (
                    <div className="text-xs text-gray-500">
                      محصول:{" "}
                      <Link
                        href={`/products/${review.product.slug}`}
                        className="text-blue-600 hover:underline font-medium"
                      >
                        {review.product.title}
                      </Link>
                    </div>
                  )}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={processingId === review._id}
                    onClick={() => handleToggleApprove(review)}
                    className={`px-3.5 py-1.5 rounded-xl text-xs font-medium transition cursor-pointer ${
                      review.isApproved
                        ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                        : "bg-green-600 text-white hover:bg-green-700"
                    }`}
                  >
                    {review.isApproved ? "لغو تایید" : "✓ تایید و انتشار"}
                  </button>

                  <button
                    type="button"
                    disabled={processingId === review._id}
                    onClick={() => handleDelete(review._id)}
                    className="px-3 py-1.5 rounded-xl bg-red-50 text-red-600 hover:bg-red-100 text-xs font-medium transition cursor-pointer"
                  >
                    حذف
                  </button>
                </div>
              </div>

              {/* متن دیدگاه */}
              <div className="space-y-1">
                {review.title && (
                  <h3 className="font-bold text-sm text-gray-800">
                    {review.title}
                  </h3>
                )}
                <p className="text-xs text-gray-600 leading-6 whitespace-pre-line">
                  {review.comment}
                </p>
              </div>

              {/* کادر ثبت یا ویرایش پاسخ مدیر */}
              <div className="pt-2 flex flex-col sm:flex-row gap-2">
                <input
                  type="text"
                  value={replyTexts[review._id] || ""}
                  onChange={(e) =>
                    setReplyTexts({
                      ...replyTexts,
                      [review._id]: e.target.value,
                    })
                  }
                  placeholder="نوشتن پاسخ مدیر فروشگاه برای این دیدگاه..."
                  className="flex-1 px-3.5 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  disabled={processingId === review._id}
                  onClick={() => handleSaveReply(review._id)}
                  className="px-4 py-2 bg-slate-800 hover:bg-slate-900 text-white text-xs font-medium rounded-xl transition cursor-pointer shrink-0"
                >
                  ثبت پاسخ و تایید
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}