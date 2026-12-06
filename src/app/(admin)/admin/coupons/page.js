"use client";

import { useState, useEffect } from "react";

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `خطای سرور (کد: ${res.status})` };
  }
}

export default function AdminCouponsPage() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    code: "",
    discountType: "PERCENTAGE",
    discountValue: "",
    minOrderAmount: "0",
    maxDiscount: "",
    usageLimit: "100",
    expiresAt: "",
    isActive: true,
  });

  const fetchCoupons = async () => {
    try {
      const res = await fetch("/api/coupons");
      const data = await parseSafeJson(res);
      setCoupons(
        Array.isArray(data.coupons)
          ? data.coupons
          : Array.isArray(data)
          ? data
          : []
      );
    } catch {
      setMessage({ type: "error", text: "خطا در دریافت کدهای تخفیف." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCoupons();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/coupons", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: formData.code.trim().toUpperCase(),
          discountType: formData.discountType,
          discountValue: Number(formData.discountValue) || 0,
          minOrderAmount: Number(formData.minOrderAmount) || 0,
          maxDiscount: formData.maxDiscount ? Number(formData.maxDiscount) : 0,
          usageLimit: Number(formData.usageLimit) || 100,
          expiresAt: formData.expiresAt || undefined,
          isActive: Boolean(formData.isActive),
        }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در ساخت کد تخفیف.",
        });
      } else {
        setMessage({
          type: "success",
          text: data.message || "کد تخفیف جدید ساخته شد.",
        });
        setFormData({
          code: "",
          discountType: "PERCENTAGE",
          discountValue: "",
          minOrderAmount: "0",
          maxDiscount: "",
          usageLimit: "100",
          expiresAt: "",
          isActive: true,
        });
        fetchCoupons();
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (coupon) => {
    if (!window.confirm(`کد تخفیف «${coupon.code}» حذف شود؟`)) return;

    try {
      const res = await fetch(`/api/coupons/${coupon._id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setCoupons((prev) => prev.filter((c) => c._id !== coupon._id));
        setMessage({ type: "success", text: "کد تخفیف حذف شد." });
      }
    } catch {
      setMessage({ type: "error", text: "خطا در حذف کد تخفیف." });
    }
  };

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            مدیریت کدهای تخفیف
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            تعریف کدهای تخفیف درصدی یا مبلغ ثابت برای مشتریان فروشگاه
          </p>
        </div>
        <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
          {coupons.length.toLocaleString("fa-IR")} کد تخفیف
        </span>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-xl text-xs sm:text-sm border ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300"
              : "bg-red-50 border-red-200 text-red-600 dark:bg-red-950/50 dark:border-red-800 dark:text-red-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* فرم ساخت کد تخفیف */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors"
      >
        <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
          ایجاد کد تخفیف جدید
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              کد تخفیف (انگلیسی)
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={formData.code}
              onChange={(e) =>
                setFormData({ ...formData, code: e.target.value.toUpperCase() })
              }
              placeholder="KASRA20"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              نوع تخفیف
            </label>
            <select
              value={formData.discountType}
              onChange={(e) =>
                setFormData({ ...formData, discountType: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
            >
              <option value="PERCENTAGE">درصدی (٪)</option>
              <option value="FIXED">مبلغ ثابت (تومان)</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              مقدار تخفیف
            </label>
            <input
              type="number"
              min="1"
              required
              dir="ltr"
              value={formData.discountValue}
              onChange={(e) =>
                setFormData({ ...formData, discountValue: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              حداقل مبلغ سبد خرید (تومان)
            </label>
            <input
              type="number"
              min="0"
              dir="ltr"
              value={formData.minOrderAmount}
              onChange={(e) =>
                setFormData({ ...formData, minOrderAmount: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              سقف تعداد استفاده
            </label>
            <input
              type="number"
              min="1"
              dir="ltr"
              value={formData.usageLimit}
              onChange={(e) =>
                setFormData({ ...formData, usageLimit: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              تاریخ انقضا (اختیاری)
            </label>
            <input
              type="date"
              dir="ltr"
              value={formData.expiresAt}
              onChange={(e) =>
                setFormData({ ...formData, expiresAt: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
            />
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            {saving ? "در حال ذخیره..." : "ثبت کد تخفیف"}
          </button>
        </div>
      </form>

      {/* جدول کدهای تخفیف */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
        {loading ? (
          <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
            در حال بارگذاری...
          </p>
        ) : coupons.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
            هنوز کد تخفیفی ایجاد نشده است.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/70 text-gray-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium rounded-tr-lg">کد تخفیف</th>
                  <th className="py-3 px-4 font-medium">مقدار</th>
                  <th className="py-3 px-4 font-medium">حداقل خرید</th>
                  <th className="py-3 px-4 font-medium">مصرف‌شده</th>
                  <th className="py-3 px-4 font-medium rounded-tl-lg text-end">
                    عملیات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {coupons.map((c) => (
                  <tr
                    key={c._id}
                    className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition"
                  >
                    <td className="py-3.5 px-4 font-mono font-extrabold text-blue-600 dark:text-blue-400">
                      {c.code}
                    </td>
                    <td className="py-3.5 px-4 font-bold text-gray-800 dark:text-white">
                      {c.discountType === "PERCENTAGE"
                        ? `${(c.discountValue || 0).toLocaleString("fa-IR")}٪`
                        : `${(c.discountValue || 0).toLocaleString("fa-IR")} تومان`}
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 dark:text-slate-300">
                      {(c.minOrderAmount || 0).toLocaleString("fa-IR")} تومان
                    </td>
                    <td className="py-3.5 px-4 text-gray-600 dark:text-slate-300">
                      {(c.usedCount || 0).toLocaleString("fa-IR")} /{" "}
                      {(c.usageLimit || 0).toLocaleString("fa-IR")}
                    </td>
                    <td className="py-3.5 px-4 text-end">
                      <button
                        type="button"
                        onClick={() => handleDelete(c)}
                        className="font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        حذف
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}