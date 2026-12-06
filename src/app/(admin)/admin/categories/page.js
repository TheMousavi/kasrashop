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

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [message, setMessage] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    name: "",
    slug: "",
    description: "",
    image: "",
    isActive: true,
  });

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/categories");
      const data = await parseSafeJson(res);
      setCategories(
        Array.isArray(data.categories)
          ? data.categories
          : Array.isArray(data)
          ? data
          : []
      );
    } catch {
      setMessage({ type: "error", text: "خطا در دریافت دسته‌بندی‌ها." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      name: "",
      slug: "",
      description: "",
      image: "",
      isActive: true,
    });
  };

  const handleImageUpload = async (e) => {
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
          image: data.url || data.fileUrl || "",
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

    const generatedSlug =
      formData.slug.trim() ||
      formData.name
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^\w\u0600-\u06FF-]+/g, "");

    try {
      const url = editingId
        ? `/api/categories/${editingId}`
        : "/api/categories";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          slug: generatedSlug,
        }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در ذخیره دسته‌بندی.",
        });
      } else {
        setMessage({
          type: "success",
          text: data.message || "دسته‌بندی با موفقیت ذخیره شد.",
        });
        resetForm();
        fetchCategories();
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (cat) => {
    setEditingId(cat._id);
    setFormData({
      name: cat.name || "",
      slug: cat.slug || "",
      description: cat.description || "",
      image: cat.image || "",
      isActive: cat.isActive !== undefined ? Boolean(cat.isActive) : true,
    });
  };

  const handleDelete = async (cat) => {
    if (!window.confirm(`آیا از حذف دسته‌بندی «${cat.name}» مطمئن هستید؟`)) {
      return;
    }

    try {
      const res = await fetch(`/api/categories/${cat._id}`, {
        method: "DELETE",
      });
      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در حذف دسته‌بندی.",
        });
      } else {
        setMessage({
          type: "success",
          text: data.message || "دسته‌بندی حذف شد.",
        });
        setCategories((prev) => prev.filter((c) => c._id !== cat._id));
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    }
  };

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            مدیریت دسته‌بندی‌های فروشگاه
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            ایجاد و سازمان‌دهی گروه‌های کالایی فروشگاه
          </p>
        </div>
        <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
          {categories.length.toLocaleString("fa-IR")} دسته‌بندی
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

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* فرم افزودن / ویرایش */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-5 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors"
        >
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
            <h2 className="font-bold text-base text-gray-800 dark:text-white">
              {editingId ? "ویرایش دسته‌بندی" : "افزودن دسته‌بندی جدید"}
            </h2>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs text-gray-500 dark:text-slate-400 cursor-pointer"
              >
                انصراف
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              نام دسته‌بندی
            </label>
            <input
              type="text"
              required
              value={formData.name}
              onChange={(e) =>
                setFormData({ ...formData, name: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              نامک (Slug)
            </label>
            <input
              type="text"
              dir="ltr"
              value={formData.slug}
              onChange={(e) =>
                setFormData({ ...formData, slug: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              تصویر دسته‌بندی
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={formData.image}
                onChange={(e) =>
                  setFormData({ ...formData, image: e.target.value })
                }
                className="flex-1 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs text-left font-mono"
              />
              <label className="px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold cursor-pointer shrink-0">
                {uploading ? "..." : "آپلود"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              توضیحات سئو (اختیاری)
            </label>
            <textarea
              rows={2}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm"
            />
          </div>

          <label className="flex items-center gap-2 text-xs text-gray-700 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={formData.isActive}
              onChange={(e) =>
                setFormData({ ...formData, isActive: e.target.checked })
              }
              className="w-4 h-4 text-blue-600 rounded border-gray-300 dark:border-slate-600"
            />
            نمایش فعال در فروشگاه
          </label>

          <button
            type="submit"
            disabled={saving}
            className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-sm font-bold transition cursor-pointer"
          >
            {saving
              ? "در حال ذخیره..."
              : editingId
              ? "ذخیره تغییرات"
              : "افزودن دسته‌بندی"}
          </button>
        </form>

        {/* لیست دسته‌بندی‌ها */}
        <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
          <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
            لیست دسته‌بندی‌ها
          </h2>

          {loading ? (
            <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
              در حال بارگذاری...
            </p>
          ) : categories.length === 0 ? (
            <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
              هنوز دسته‌بندی ثبت نشده است.
            </p>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-slate-800">
              {categories.map((cat) => (
                <div
                  key={cat._id}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3 text-xs"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-slate-800 overflow-hidden flex items-center justify-center font-bold text-blue-600 dark:text-blue-400">
                      {cat.image ? (
                        <img
                          src={cat.image}
                          alt={cat.name}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        cat.name?.charAt(0)
                      )}
                    </div>
                    <div>
                      <div className="font-bold text-sm text-gray-800 dark:text-white">
                        {cat.name}
                      </div>
                      <div className="font-mono text-[11px] text-gray-400 dark:text-slate-400">
                        /{cat.slug}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => handleEdit(cat)}
                      className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                    >
                      ویرایش
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(cat)}
                      className="font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                    >
                      حذف
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}