"use client";

import { useState, useEffect } from "react";

const THEME_OPTIONS = {
  blue: {
    label: "آبی و بنفش (پیشنهاد ویژه)",
    gradient: "from-blue-600 via-indigo-600 to-violet-700",
    badgeStyle: "bg-amber-400 text-slate-950",
  },
  emerald: {
    label: "سبز زمردی (اطلاعیه ارسال)",
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    badgeStyle: "bg-white text-emerald-800",
  },
  rose: {
    label: "قرمز و نارنجی (جشنواره و تخفیف)",
    gradient: "from-rose-600 via-pink-600 to-orange-600",
    badgeStyle: "bg-white text-rose-700",
  },
  slate: {
    label: "سرمه‌ای تیره (رسمی و پشتیبانی)",
    gradient: "from-slate-800 via-slate-900 to-blue-950",
    badgeStyle: "bg-blue-400 text-slate-950",
  },
  amber: {
    label: "طلایی و کهربایی (خبر فوری)",
    gradient: "from-amber-600 via-orange-600 to-red-600",
    badgeStyle: "bg-slate-950 text-amber-300",
  },
};

const DEFAULT_SAMPLE_SLIDES = [
  {
    badge: "جشنواره فروش ویژه",
    date: "اطلاعیه شماره ۱ • به‌روزرسانی جدید",
    title:
      "جشنواره تخفیف‌های فصلی KasraShop آغاز شد؛ تا ۴۰٪ تخفیف روی کالاهای منتخب!",
    description:
      "فرصت محدود برای خرید جدیدترین محصولات دیجیتال و لوازم جانبی با قیمت استثنایی و ارسال رایگان به سراسر کشور.",
    buttonText: "مشاهده کالاهای تخفیف‌دار",
    buttonLink: "/products?available=true",
    theme: "blue",
    isActive: true,
  },
  {
    badge: "اطلاعیه ارسال سریع",
    date: "اطلاعیه مهم سیستم لجستیک",
    title:
      "تحویل اکسپرس زیر ۲۴ ساعت برای سفارش‌های ثبت‌شده در شهرهای بزرگ فعال شد",
    description:
      "تمامی سفارش‌هایی که تا ساعت ۱۶ ثبت شوند، در همان روز پردازش و با بسته‌بندی ایمن تحویل ناوگان ارسال سریع می‌گردند.",
    buttonText: "بررسی محصولات آماده ارسال",
    buttonLink: "/products?sort=newest",
    theme: "emerald",
    isActive: true,
  },
];

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `پاسخ نامعتبر از سرور (کد: ${res.status})` };
  }
}

export default function AdminSlidesPage() {
  const [slides, setSlides] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editingIndex, setEditingIndex] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    badge: "جشنواره ویژه",
    date: "",
    title: "",
    description: "",
    buttonText: "مشاهده محصولات",
    buttonLink: "/products",
    theme: "blue",
    isActive: true,
  });

  useEffect(() => {
    fetch("/api/settings/slides")
      .then((res) => parseSafeJson(res))
      .then((data) => {
        if (Array.isArray(data.slides)) {
          setSlides(data.slides);
        } else {
          setSlides(DEFAULT_SAMPLE_SLIDES);
        }
      })
      .catch(() => {
        setMessage({ type: "error", text: "خطا در دریافت لیست اسلایدها." });
      })
      .finally(() => setLoading(false));
  }, []);

  const persistSlides = async (nextSlides, successText) => {
    setSaving(true);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/settings/slides", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slides: nextSlides }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در ذخیره‌سازی اسلایدها.",
        });
        return false;
      }

      setSlides(data.slides || nextSlides);
      setMessage({ type: "success", text: successText || data.message });
      return true;
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
      return false;
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setEditingIndex(null);
    setFormData({
      badge: "جشنواره ویژه",
      date: "",
      title: "",
      description: "",
      buttonText: "مشاهده محصولات",
      buttonLink: "/products",
      theme: "blue",
      isActive: true,
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;

    const updatedList = [...slides];
    if (editingIndex !== null) {
      updatedList[editingIndex] = { ...formData };
    } else {
      updatedList.unshift({ ...formData });
    }

    const ok = await persistSlides(
      updatedList,
      editingIndex !== null
        ? "اسلاید ویرایش و در صفحه اصلی ذخیره شد."
        : "اسلاید جدید به اسلایدر صفحه اصلی اضافه شد."
    );

    if (ok) resetForm();
  };

  const handleEdit = (index) => {
    const target = slides[index];
    setEditingIndex(index);
    setFormData({
      badge: target.badge || "",
      date: target.date || "",
      title: target.title || "",
      description: target.description || "",
      buttonText: target.buttonText || "مشاهده",
      buttonLink: target.buttonLink || "/products",
      theme: THEME_OPTIONS[target.theme] ? target.theme : "blue",
      isActive: target.isActive !== undefined ? Boolean(target.isActive) : true,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleToggleActive = async (index) => {
    const updatedList = slides.map((item, idx) =>
      idx === index ? { ...item, isActive: !item.isActive } : item
    );
    await persistSlides(updatedList, "وضعیت نمایش اسلاید به‌روزرسانی شد.");
  };

  const handleMove = async (index, direction) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= slides.length) return;

    const updatedList = [...slides];
    const [movedItem] = updatedList.splice(index, 1);
    updatedList.splice(targetIndex, 0, movedItem);
    await persistSlides(updatedList, "ترتیب نمایش اسلایدها ذخیره شد.");
  };

  const handleDelete = async (index) => {
    if (!window.confirm("آیا از حذف این اسلاید اطلاعیه مطمئن هستید؟")) return;
    const updatedList = slides.filter((_, idx) => idx !== index);
    const ok = await persistSlides(updatedList, "اسلاید با موفقیت حذف شد.");
    if (ok && editingIndex === index) resetForm();
  };

  const handleLoadSamples = async () => {
    const merged = [...slides, ...DEFAULT_SAMPLE_SLIDES];
    await persistSlides(merged, "اسلایدهای نمونه با موفقیت اضافه شدند.");
  };

  const previewTheme = THEME_OPTIONS[formData.theme] || THEME_OPTIONS.blue;

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            مدیریت اسلایدر اطلاعیه‌ها و اخبار صفحه اصلی
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            اسلایدهای اطلاع‌رسانی، جشنواره‌ها و اخبار مهم فروشگاه را بسازید و اولویت نمایش را تنظیم کنید
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={handleLoadSamples}
            className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
          >
            + افزودن اسلایدهای نمونه
          </button>
          <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
            {slides.filter((s) => s.isActive).length.toLocaleString("fa-IR")}{" "}
            اسلاید فعال
          </span>
        </div>
      </div>

      {message.text && (
        <div
          className={`w-full p-4 rounded-xl text-xs sm:text-sm border ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300"
              : "bg-red-50 border-red-200 text-red-600 dark:bg-red-950/50 dark:border-red-800 dark:text-red-300"
          }`}
        >
          {message.text}
        </div>
      )}

      <div className="w-full grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-5 transition-colors">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
            <h2 className="font-bold text-gray-800 dark:text-white">
              {editingIndex !== null
                ? `ویرایش اسلاید شماره ${(editingIndex + 1).toLocaleString("fa-IR")}`
                : "افزودن اسلاید جدید"}
            </h2>
            {editingIndex !== null && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-gray-500 dark:text-slate-400 cursor-pointer"
              >
                انصراف
              </button>
            )}
          </div>

          <div
            className={`rounded-2xl bg-gradient-to-l ${previewTheme.gradient} p-5 text-white space-y-2.5 shadow-sm`}
          >
            <div className="flex items-center gap-2">
              <span
                className={`px-2.5 py-0.5 rounded-full text-[10px] font-extrabold ${previewTheme.badgeStyle}`}
              >
                {formData.badge || "برچسب اطلاعیه"}
              </span>
              {formData.date && (
                <span className="text-[11px] text-white/80">{formData.date}</span>
              )}
            </div>
            <div className="font-extrabold text-sm leading-snug">
              {formData.title || "پیش‌نمایش عنوان اطلاعیه در این بخش نمایش داده می‌شود"}
            </div>
            {formData.description && (
              <p className="text-[11px] text-white/90 line-clamp-2 leading-relaxed">
                {formData.description}
              </p>
            )}
            <div className="pt-1">
              <span className="inline-block px-3 py-1 rounded-lg bg-white text-slate-900 text-[11px] font-bold">
                {formData.buttonText || "مشاهده"} ←
              </span>
            </div>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  نشان (Badge)
                </label>
                <input
                  type="text"
                  value={formData.badge}
                  onChange={(e) =>
                    setFormData({ ...formData, badge: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  زیرعنوان یا تاریخ
                </label>
                <input
                  type="text"
                  value={formData.date}
                  onChange={(e) =>
                    setFormData({ ...formData, date: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                عنوان اصلی اطلاعیه
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) =>
                  setFormData({ ...formData, title: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                توضیحات تکمیلی
              </label>
              <textarea
                rows={3}
                value={formData.description}
                onChange={(e) =>
                  setFormData({ ...formData, description: e.target.value })
                }
                className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  متن دکمه
                </label>
                <input
                  type="text"
                  value={formData.buttonText}
                  onChange={(e) =>
                    setFormData({ ...formData, buttonText: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  لینک مقصد دکمه
                </label>
                <input
                  type="text"
                  dir="ltr"
                  value={formData.buttonLink}
                  onChange={(e) =>
                    setFormData({ ...formData, buttonLink: e.target.value })
                  }
                  className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 items-center">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  رنگ پس‌زمینه اسلاید
                </label>
                <select
                  value={formData.theme}
                  onChange={(e) =>
                    setFormData({ ...formData, theme: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs"
                >
                  {Object.entries(THEME_OPTIONS).map(([key, item]) => (
                    <option key={key} value={key}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex items-center gap-2 text-xs font-medium text-gray-700 dark:text-slate-300 pt-5 cursor-pointer">
                <input
                  type="checkbox"
                  checked={formData.isActive}
                  onChange={(e) =>
                    setFormData({ ...formData, isActive: e.target.checked })
                  }
                  className="w-4 h-4 text-blue-600 rounded border-gray-300 dark:border-slate-600 cursor-pointer"
                />
                نمایش فعال در صفحه اصلی
              </label>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-sm font-bold rounded-xl transition cursor-pointer"
            >
              {saving
                ? "در حال ذخیره‌سازی..."
                : editingIndex !== null
                ? "ذخیره تغییرات اسلاید"
                : "افزودن به اسلایدر صفحه اصلی"}
            </button>
          </form>
        </div>

        {/* لیست اسلایدها */}
        <div className="xl:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
            <h2 className="font-bold text-gray-800 dark:text-white">
              لیست اسلایدهای ثبت‌شده ({slides.length.toLocaleString("fa-IR")} اسلاید)
            </h2>
            <span className="text-xs text-gray-400 dark:text-slate-500">
              ترتیب از بالا به پایین نمایش داده می‌شود
            </span>
          </div>

          {loading ? (
            <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
              در حال بارگذاری اسلایدها...
            </p>
          ) : slides.length === 0 ? (
            <div className="border border-dashed border-gray-200 dark:border-slate-700 rounded-2xl p-10 text-center space-y-3">
              <p className="text-xs text-gray-500 dark:text-slate-400">
                هیچ اسلایدی ثبت نشده است.
              </p>
              <button
                type="button"
                onClick={handleLoadSamples}
                className="px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-bold cursor-pointer"
              >
                بارگذاری اسلایدهای نمونه آماده
              </button>
            </div>
          ) : (
            <div className="space-y-3.5">
              {slides.map((slide, index) => {
                const themeObj =
                  THEME_OPTIONS[slide.theme] || THEME_OPTIONS.blue;

                return (
                  <div
                    key={slide._id || index}
                    className={`p-4 rounded-2xl border transition space-y-3 ${
                      slide.isActive
                        ? "border-gray-200 dark:border-slate-700 bg-gray-50/70 dark:bg-slate-800/60"
                        : "border-gray-200/60 dark:border-slate-800 bg-gray-100/60 dark:bg-slate-800/30 opacity-70"
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gradient-to-l ${themeObj.gradient} text-white`}
                          >
                            {slide.badge || "اطلاعیه"}
                          </span>
                          {slide.date && (
                            <span className="text-xs text-gray-400 dark:text-slate-400">
                              {slide.date}
                            </span>
                          )}
                          <span
                            className={`text-[11px] px-2 py-0.5 rounded-full font-medium ${
                              slide.isActive
                                ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                                : "bg-gray-200 text-gray-600 dark:bg-slate-700 dark:text-slate-300"
                            }`}
                          >
                            {slide.isActive ? "فعال" : "غیرفعال"}
                          </span>
                        </div>

                        <h3 className="font-bold text-sm text-gray-800 dark:text-white pt-1">
                          {slide.title}
                        </h3>

                        {slide.description && (
                          <p className="text-xs text-gray-600 dark:text-slate-300 leading-relaxed">
                            {slide.description}
                          </p>
                        )}
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        <button
                          type="button"
                          disabled={saving || index === 0}
                          onClick={() => handleMove(index, -1)}
                          className="w-8 h-8 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 disabled:opacity-40 text-xs font-bold cursor-pointer"
                        >
                          ↑
                        </button>
                        <button
                          type="button"
                          disabled={saving || index === slides.length - 1}
                          onClick={() => handleMove(index, 1)}
                          className="w-8 h-8 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 disabled:opacity-40 text-xs font-bold cursor-pointer"
                        >
                          ↓
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleToggleActive(index)}
                          className="px-2.5 h-8 rounded-lg border border-gray-200 dark:border-slate-700 bg-white dark:bg-slate-900 text-gray-700 dark:text-slate-200 text-xs font-medium cursor-pointer"
                        >
                          {slide.isActive ? "مخفی" : "نمایش"}
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleEdit(index)}
                          className="px-2.5 h-8 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-bold cursor-pointer"
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          disabled={saving}
                          onClick={() => handleDelete(index)}
                          className="px-2.5 h-8 rounded-lg bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-bold cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
                    </div>

                    <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-slate-400 border-t border-gray-200/70 dark:border-slate-700/70 pt-2">
                      <span>دکمه: {slide.buttonText || "مشاهده"}</span>
                      <span className="font-mono">
                        {slide.buttonLink || "/products"}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}