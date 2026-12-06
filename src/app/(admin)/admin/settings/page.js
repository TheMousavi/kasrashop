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

export default function AdminSettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    siteName: "KasraShop",
    siteDescription: "",
    heroTitle: "",
    heroSubtitle: "",
    heroButtonText: "مشاهده همه محصولات",
    heroButtonLink: "/products",
    heroImage: "",
    announcementText: "",
    isAnnouncementActive: false,
    phone: "",
    email: "",
    address: "",
    shippingCost: "0",
    freeShippingThreshold: "0",
  });

  useEffect(() => {
    fetch("/api/settings")
      .then((res) => parseSafeJson(res))
      .then((data) => {
        const s = data.setting || data.settings || data;
        if (s && typeof s === "object") {
          setFormData({
            siteName: s.siteName || "KasraShop",
            siteDescription: s.siteDescription || "",
            heroTitle: s.heroTitle || s.bannerTitle || "",
            heroSubtitle: s.heroSubtitle || s.bannerSubtitle || "",
            heroButtonText: s.heroButtonText || "مشاهده همه محصولات",
            heroButtonLink: s.heroButtonLink || "/products",
            heroImage: s.heroImage || s.bannerImage || "",
            announcementText: s.announcementText || s.topBarText || "",
            isAnnouncementActive: Boolean(s.isAnnouncementActive),
            phone: s.phone || s.contactPhone || "",
            email: s.email || s.contactEmail || "",
            address: s.address || s.contactAddress || "",
            shippingCost: String(s.shippingCost ?? 0),
            freeShippingThreshold: String(s.freeShippingThreshold ?? 0),
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleHeroImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    try {
      const body = new FormData();
      body.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body });
      const data = await parseSafeJson(res);
      if (res.ok) {
        setFormData((prev) => ({
          ...prev,
          heroImage: data.url || data.fileUrl || "",
        }));
      }
    } finally {
      setUploading(false);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          shippingCost: Number(formData.shippingCost) || 0,
          freeShippingThreshold: Number(formData.freeShippingThreshold) || 0,
        }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در ذخیره تنظیمات.",
        });
      } else {
        setMessage({
          type: "success",
          text: data.message || "تنظیمات فروشگاه با موفقیت ذخیره شد.",
        });
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="w-full bg-white dark:bg-slate-900 p-8 rounded-2xl border border-gray-100 dark:border-slate-800 text-center text-xs text-gray-500 dark:text-slate-400">
        در حال بارگذاری تنظیمات فروشگاه...
      </div>
    );
  }

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
        <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
          تنظیمات عمومی فروشگاه
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
          مدیریت نام و توضیحات سئو، بنر اصلی صفحه اول، نوار اطلاع‌رسانی و اطلاعات تماس فوتر
        </p>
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

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* اطلاعات هویتی و سئو */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
            اطلاعات پایه و سئو
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                نام فروشگاه
              </label>
              <input
                type="text"
                required
                value={formData.siteName}
                onChange={(e) =>
                  setFormData({ ...formData, siteName: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                توضیحات متا (سئو و فوتر)
              </label>
              <input
                type="text"
                value={formData.siteDescription}
                onChange={(e) =>
                  setFormData({ ...formData, siteDescription: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>
          </div>
        </div>

        {/* تنظیمات بنر اصلی صفحه اول */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
            بنر اصلی صفحه اول (Hero)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                تیتر اصلی بنر
              </label>
              <input
                type="text"
                value={formData.heroTitle}
                onChange={(e) =>
                  setFormData({ ...formData, heroTitle: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                زیرعنوان بنر
              </label>
              <input
                type="text"
                value={formData.heroSubtitle}
                onChange={(e) =>
                  setFormData({ ...formData, heroSubtitle: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                متن دکمه بنر
              </label>
              <input
                type="text"
                value={formData.heroButtonText}
                onChange={(e) =>
                  setFormData({ ...formData, heroButtonText: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                لینک دکمه بنر
              </label>
              <input
                type="text"
                dir="ltr"
                value={formData.heroButtonLink}
                onChange={(e) =>
                  setFormData({ ...formData, heroButtonLink: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                تصویر بنر (اختیاری)
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  dir="ltr"
                  value={formData.heroImage}
                  onChange={(e) =>
                    setFormData({ ...formData, heroImage: e.target.value })
                  }
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
                />
                <label className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold cursor-pointer shrink-0">
                  {uploading ? "..." : "آپلود تصویر"}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleHeroImageUpload}
                    className="hidden"
                  />
                </label>
              </div>
            </div>
          </div>
        </div>

        {/* نوار اطلاع‌رسانی بالای هدر و اطلاعات تماس */}
        <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
            نوار اطلاع‌رسانی و اطلاعات تماس
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                متن نوار اطلاع‌رسانی بالای سایت
              </label>
              <input
                type="text"
                value={formData.announcementText}
                onChange={(e) =>
                  setFormData({ ...formData, announcementText: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-slate-300 pt-5 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isAnnouncementActive}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    isAnnouncementActive: e.target.checked,
                  })
                }
                className="w-4 h-4 text-blue-600 rounded border-gray-300 dark:border-slate-600"
              />
              نمایش فعال نوار اطلاع‌رسانی بالا
            </label>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                تلفن پشتیبانی
              </label>
              <input
                type="text"
                value={formData.phone}
                onChange={(e) =>
                  setFormData({ ...formData, phone: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                ایمیل پشتیبانی
              </label>
              <input
                type="email"
                dir="ltr"
                value={formData.email}
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                نشانی فروشگاه
              </label>
              <input
                type="text"
                value={formData.address}
                onChange={(e) =>
                  setFormData({ ...formData, address: e.target.value })
                }
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-gray-100 dark:border-slate-800">
            <button
              type="submit"
              disabled={saving}
              className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
            >
              {saving ? "در حال ذخیره..." : "ذخیره تمام تنظیمات"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}