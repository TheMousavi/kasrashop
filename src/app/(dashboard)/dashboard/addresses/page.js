"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `خطای سرور (کد: ${res.status})` };
  }
}

export default function UserAddressesPage() {
  const { data: session } = useSession();
  const [addresses, setAddresses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    title: "منزل",
    fullName: "",
    phone: "",
    province: "",
    city: "",
    address: "",
    postalCode: "",
    isDefault: false,
  });

  useEffect(() => {
    if (session?.user?.name && !formData.fullName) {
      setFormData((prev) => ({ ...prev, fullName: session.user.name }));
    }
  }, [session]);

  const fetchAddresses = async () => {
    try {
      const res = await fetch("/api/user/addresses");
      const data = await parseSafeJson(res);
      if (Array.isArray(data.addresses)) {
        setAddresses(data.addresses);
      }
    } catch {
      setMessage({ type: "error", text: "خطا در دریافت لیست آدرس‌ها." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAddresses();
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/user/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          fullAddress: formData.address,
        }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در ثبت آدرس جدید.",
        });
        return;
      }

      setMessage({
        type: "success",
        text: data.message || "آدرس جدید با موفقیت ذخیره شد.",
      });
      setFormData({
        title: "منزل",
        fullName: session?.user?.name || "",
        phone: "",
        province: "",
        city: "",
        address: "",
        postalCode: "",
        isDefault: false,
      });

      if (Array.isArray(data.addresses)) {
        setAddresses(data.addresses);
      } else {
        fetchAddresses();
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (addressId) => {
    if (!window.confirm("آیا از حذف این آدرس مطمئن هستید؟")) return;

    setMessage({ type: "", text: "" });
    try {
      let res = await fetch(`/api/user/addresses/${addressId}`, {
        method: "DELETE",
      });

      if (res.status === 404) {
        res = await fetch("/api/user/addresses", {
          method: "DELETE",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ addressId, id: addressId }),
        });
      }

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در حذف آدرس.",
        });
        return;
      }

      setMessage({
        type: "success",
        text: data.message || "آدرس با موفقیت حذف شد.",
      });
      setAddresses((prev) => prev.filter((a) => a._id !== addressId));
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    }
  };

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* هدر صفحه */}
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            آدرس‌های من
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            مدیریت نشانی‌های تحویل سفارش برای خرید سریع‌تر
          </p>
        </div>
        <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
          {addresses.length.toLocaleString("fa-IR")} آدرس ثبت‌شده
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

      {/* فرم افزودن آدرس جدید */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors"
      >
        <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
          افزودن آدرس جدید
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              عنوان آدرس (مثال: منزل، محل کار)
            </label>
            <input
              type="text"
              required
              value={formData.title}
              onChange={(e) =>
                setFormData({ ...formData, title: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              نام و نام خانوادگی گیرنده
            </label>
            <input
              type="text"
              required
              value={formData.fullName}
              onChange={(e) =>
                setFormData({ ...formData, fullName: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              شماره موبایل
            </label>
            <input
              type="tel"
              required
              dir="ltr"
              value={formData.phone}
              onChange={(e) =>
                setFormData({ ...formData, phone: e.target.value })
              }
              placeholder="09123456789"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              استان
            </label>
            <input
              type="text"
              required
              value={formData.province}
              onChange={(e) =>
                setFormData({ ...formData, province: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              شهر
            </label>
            <input
              type="text"
              required
              value={formData.city}
              onChange={(e) =>
                setFormData({ ...formData, city: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              کد پستی ۱۰ رقمی
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={formData.postalCode}
              onChange={(e) =>
                setFormData({ ...formData, postalCode: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="sm:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              نشانی کامل پستی
            </label>
            <textarea
              rows={2}
              required
              value={formData.address}
              onChange={(e) =>
                setFormData({ ...formData, address: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isDefault}
              onChange={(e) =>
                setFormData({ ...formData, isDefault: e.target.checked })
              }
              className="w-4 h-4 text-blue-600 rounded border-gray-300 dark:border-slate-600 cursor-pointer"
            />
            تنظیم به عنوان آدرس پیش‌فرض
          </label>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            {saving ? "در حال ذخیره..." : "ذخیره آدرس جدید"}
          </button>
        </div>
      </form>

      {/* لیست آدرس‌های ثبت‌شده */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 text-center text-xs text-gray-500 dark:text-slate-400">
          در حال بارگذاری آدرس‌ها...
        </div>
      ) : addresses.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-10 rounded-2xl border border-gray-100 dark:border-slate-800 text-center text-xs sm:text-sm text-gray-500 dark:text-slate-400">
          هنوز آدرسی ثبت نکرده‌اید. از فرم بالا اولین آدرس خود را اضافه کنید.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {addresses.map((addr) => (
            <div
              key={addr._id}
              className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-3 transition-colors"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-gray-800 dark:text-white">
                    {addr.title || "آدرس"}
                  </span>
                  {addr.isDefault && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300">
                      پیش‌فرض
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => handleDelete(addr._id)}
                  className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                >
                  حذف
                </button>
              </div>

              <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
                {addr.province ? `${addr.province}، ` : ""}
                {addr.city ? `${addr.city} - ` : ""}
                {addr.address || addr.fullAddress}
              </p>

              <div className="pt-2 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-[11px] text-gray-500 dark:text-slate-400">
                <span>گیرنده: {addr.fullName || "—"}</span>
                <span className="font-mono">موبایل: {addr.phone || "—"}</span>
                <span className="font-mono">
                  کد پستی: {addr.postalCode || "—"}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}