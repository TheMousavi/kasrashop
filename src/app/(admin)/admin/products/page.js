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

export default function AdminProductsPage() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    title: "",
    slug: "",
    description: "",
    price: "",
    discountPrice: "",
    stock: "10",
    category: "",
    imageUrl: "",
    specifications: [{ key: "", value: "" }],
    isFeatured: false,
    isActive: true,
  });

  const fetchData = async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch("/api/products"),
        fetch("/api/categories"),
      ]);
      const [prodData, catData] = await Promise.all([
        parseSafeJson(prodRes),
        parseSafeJson(catRes),
      ]);

      const prodList = Array.isArray(prodData.products)
        ? prodData.products
        : Array.isArray(prodData)
        ? prodData
        : [];
      const catList = Array.isArray(catData.categories)
        ? catData.categories
        : Array.isArray(catData)
        ? catData
        : [];

      setProducts(prodList);
      setCategories(catList);
      if (catList.length > 0 && !formData.category) {
        setFormData((prev) => ({ ...prev, category: catList[0]._id }));
      }
    } catch {
      setMessage({ type: "error", text: "خطا در دریافت اطلاعات محصولات." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setFormData({
      title: "",
      slug: "",
      description: "",
      price: "",
      discountPrice: "",
      stock: "10",
      category: categories[0]?._id || "",
      imageUrl: "",
      specifications: [{ key: "", value: "" }],
      isFeatured: false,
      isActive: true,
    });
  };

  const handleImageUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploading(true);
    setMessage({ type: "", text: "" });

    try {
      const body = new FormData();
      body.append("file", file);

      const res = await fetch("/api/upload", { method: "POST", body });
      const data = await parseSafeJson(res);

      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در آپلود تصویر.",
        });
      } else {
        setFormData((prev) => ({
          ...prev,
          imageUrl: data.url || data.fileUrl || "",
        }));
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور آپلود." });
    } finally {
      setUploading(false);
    }
  };

  const handleSpecChange = (index, field, val) => {
    const nextSpecs = [...formData.specifications];
    nextSpecs[index][field] = val;
    setFormData({ ...formData, specifications: nextSpecs });
  };

  const addSpecRow = () => {
    setFormData({
      ...formData,
      specifications: [...formData.specifications, { key: "", value: "" }],
    });
  };

  const removeSpecRow = (index) => {
    const nextSpecs = formData.specifications.filter((_, i) => i !== index);
    setFormData({
      ...formData,
      specifications: nextSpecs.length > 0 ? nextSpecs : [{ key: "", value: "" }],
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage({ type: "", text: "" });

    const generatedSlug =
      formData.slug.trim() ||
      formData.title
        .trim()
        .toLowerCase()
        .replace(/\s+/g, "-")
        .replace(/[^\w\u0600-\u06FF-]+/g, "");

    const payload = {
      title: formData.title.trim(),
      slug: generatedSlug,
      description: formData.description.trim(),
      price: Number(formData.price) || 0,
      discountPrice: Number(formData.discountPrice) || 0,
      stock: Number(formData.stock) || 0,
      category: formData.category,
      images: formData.imageUrl.trim() ? [formData.imageUrl.trim()] : [],
      specifications: formData.specifications.filter(
        (s) => s.key.trim() && s.value.trim()
      ),
      isFeatured: Boolean(formData.isFeatured),
      isActive: Boolean(formData.isActive),
    };

    try {
      const url = editingId ? `/api/products/${editingId}` : "/api/products";
      const method = editingId ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در ذخیره محصول.",
        });
      } else {
        setMessage({
          type: "success",
          text:
            data.message ||
            (editingId
              ? "محصول با موفقیت ویرایش شد."
              : "محصول جدید با موفقیت ثبت شد."),
        });
        resetForm();
        fetchData();
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (product) => {
    setEditingId(product._id);
    setMessage({ type: "", text: "" });
    setFormData({
      title: product.title || "",
      slug: product.slug || "",
      description: product.description || "",
      price: String(product.price || ""),
      discountPrice: String(product.discountPrice || ""),
      stock: String(product.stock ?? 0),
      category: product.category?._id || product.category || categories[0]?._id || "",
      imageUrl: product.images?.[0] || "",
      specifications:
        Array.isArray(product.specifications) && product.specifications.length > 0
          ? product.specifications.map((s) => ({ key: s.key, value: s.value }))
          : [{ key: "", value: "" }],
      isFeatured: Boolean(product.isFeatured),
      isActive: product.isActive !== undefined ? Boolean(product.isActive) : true,
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (product) => {
    if (!window.confirm(`آیا از حذف محصول «${product.title}» مطمئن هستید؟`)) {
      return;
    }

    try {
      const res = await fetch(`/api/products/${product._id}`, {
        method: "DELETE",
      });
      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در حذف محصول.",
        });
      } else {
        setMessage({
          type: "success",
          text: data.message || "محصول حذف شد.",
        });
        setProducts((prev) => prev.filter((p) => p._id !== product._id));
        if (editingId === product._id) resetForm();
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    }
  };

  const filteredProducts = products.filter((p) =>
    p.title?.toLowerCase().includes(searchQuery.toLowerCase().trim())
  );

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            مدیریت محصولات فروشگاه
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            افزودن کالای جدید، ویرایش قیمت و تخفیف، مدیریت موجودی انبار و مشخصات فنی
          </p>
        </div>
        <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
          {products.length.toLocaleString("fa-IR")} محصول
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

      {/* فرم افزودن / ویرایش محصول */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-5 transition-colors"
      >
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
          <h2 className="font-bold text-base text-gray-800 dark:text-white">
            {editingId ? "ویرایش مشخصات محصول" : "افزودن محصول جدید"}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="text-xs text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white cursor-pointer"
            >
              انصراف از ویرایش
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              عنوان محصول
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
              نامک (Slug)
            </label>
            <input
              type="text"
              dir="ltr"
              value={formData.slug}
              onChange={(e) =>
                setFormData({ ...formData, slug: e.target.value })
              }
              placeholder="auto-generated-slug"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              دسته‌بندی
            </label>
            <select
              required
              value={formData.category}
              onChange={(e) =>
                setFormData({ ...formData, category: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">انتخاب دسته‌بندی...</option>
              {categories.map((cat) => (
                <option key={cat._id} value={cat._id}>
                  {cat.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              قیمت اصلی (تومان)
            </label>
            <input
              type="number"
              min="0"
              required
              dir="ltr"
              value={formData.price}
              onChange={(e) =>
                setFormData({ ...formData, price: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              قیمت با تخفیف (اختیاری - تومان)
            </label>
            <input
              type="number"
              min="0"
              dir="ltr"
              value={formData.discountPrice}
              onChange={(e) =>
                setFormData({ ...formData, discountPrice: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              موجودی انبار (عدد)
            </label>
            <input
              type="number"
              min="0"
              required
              dir="ltr"
              value={formData.stock}
              onChange={(e) =>
                setFormData({ ...formData, stock: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              تصویر محصول (لینک مستقیم یا آپلود فایل)
            </label>
            <div className="flex flex-col sm:flex-row gap-2.5">
              <input
                type="text"
                dir="ltr"
                value={formData.imageUrl}
                onChange={(e) =>
                  setFormData({ ...formData, imageUrl: e.target.value })
                }
                placeholder="/uploads/product.jpg"
                className="flex-1 px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <label className="px-4 py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold cursor-pointer flex items-center justify-center shrink-0 transition">
                {uploading ? "در حال آپلود..." : "انتخاب و آپلود تصویر"}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
            </div>
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
              توضیحات معرفی محصول
            </label>
            <textarea
              rows={3}
              value={formData.description}
              onChange={(e) =>
                setFormData({ ...formData, description: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        {/* مشخصات فنی */}
        <div className="space-y-2.5 pt-2 border-t border-gray-100 dark:border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-gray-700 dark:text-slate-200">
              مشخصات فنی کالا
            </span>
            <button
              type="button"
              onClick={addSpecRow}
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
            >
              + افزودن ویژگی
            </button>
          </div>

          <div className="space-y-2">
            {formData.specifications.map((spec, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="text"
                  placeholder="عنوان ویژگی (مثال: حافظه داخلی)"
                  value={spec.key}
                  onChange={(e) => handleSpecChange(idx, "key", e.target.value)}
                  className="w-1/2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="text"
                  placeholder="مقدار (مثال: ۲۵۶ گیگابایت)"
                  value={spec.value}
                  onChange={(e) =>
                    handleSpecChange(idx, "value", e.target.value)
                  }
                  className="w-1/2 px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="button"
                  onClick={() => removeSpecRow(idx)}
                  className="px-2.5 py-2 rounded-xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 text-xs font-bold cursor-pointer"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-3 border-t border-gray-100 dark:border-slate-800">
          <div className="flex flex-wrap items-center gap-5 text-xs text-gray-700 dark:text-slate-300">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isFeatured}
                onChange={(e) =>
                  setFormData({ ...formData, isFeatured: e.target.checked })
                }
                className="w-4 h-4 text-blue-600 rounded border-gray-300 dark:border-slate-600 cursor-pointer"
              />
              نمایش در محصولات ویژه
            </label>

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={formData.isActive}
                onChange={(e) =>
                  setFormData({ ...formData, isActive: e.target.checked })
                }
                className="w-4 h-4 text-blue-600 rounded border-gray-300 dark:border-slate-600 cursor-pointer"
              />
              انتشار فعال در فروشگاه
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="px-6 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            {saving
              ? "در حال ذخیره..."
              : editingId
              ? "ذخیره تغییرات محصول"
              : "ثبت محصول جدید"}
          </button>
        </div>
      </form>

      {/* لیست محصولات */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-gray-100 dark:border-slate-800 pb-4">
          <h2 className="font-bold text-base text-gray-800 dark:text-white">
            فهرست محصولات ({filteredProducts.length.toLocaleString("fa-IR")})
          </h2>
          <input
            type="text"
            placeholder="جستجو در نام محصولات..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full sm:w-72 px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {loading ? (
          <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
            در حال بارگذاری محصولات...
          </p>
        ) : filteredProducts.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
            محصولی یافت نشد.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/70 text-gray-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium rounded-tr-lg">محصول</th>
                  <th className="py-3 px-4 font-medium">دسته‌بندی</th>
                  <th className="py-3 px-4 font-medium">قیمت</th>
                  <th className="py-3 px-4 font-medium">موجودی</th>
                  <th className="py-3 px-4 font-medium">وضعیت</th>
                  <th className="py-3 px-4 font-medium rounded-tl-lg text-end">
                    عملیات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {filteredProducts.map((product) => (
                  <tr
                    key={product._id}
                    className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition"
                  >
                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-xl bg-gray-100 dark:bg-slate-800 overflow-hidden shrink-0 flex items-center justify-center">
                          {product.images?.[0] ? (
                            <img
                              src={product.images[0]}
                              alt={product.title}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-[10px] text-gray-400">
                              عکس
                            </span>
                          )}
                        </div>
                        <div>
                          <div className="font-bold text-gray-800 dark:text-white">
                            {product.title}
                          </div>
                          {product.isFeatured && (
                            <span className="text-[10px] text-amber-600 dark:text-amber-400 font-bold">
                              ★ محصول ویژه
                            </span>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-gray-600 dark:text-slate-300">
                      {product.category?.name || "—"}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="font-extrabold text-gray-800 dark:text-slate-100">
                        {(
                          product.discountPrice > 0
                            ? product.discountPrice
                            : product.price
                        ).toLocaleString("fa-IR")}{" "}
                        تومان
                      </div>
                      {product.discountPrice > 0 && (
                        <div className="text-[11px] text-gray-400 dark:text-slate-500 line-through">
                          {product.price.toLocaleString("fa-IR")}
                        </div>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-bold text-gray-700 dark:text-slate-200">
                      {(product.stock ?? 0).toLocaleString("fa-IR")} عدد
                    </td>

                    <td className="py-3.5 px-4">
                      <span
                        className={`inline-block px-2.5 py-1 rounded-full font-medium ${
                          product.isActive !== false
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : "bg-gray-100 text-gray-600 dark:bg-slate-800 dark:text-slate-400"
                        }`}
                      >
                        {product.isActive !== false ? "فعال" : "غیرفعال"}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-end">
                      <div className="inline-flex items-center gap-3">
                        <button
                          type="button"
                          onClick={() => handleEdit(product)}
                          className="font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                        >
                          ویرایش
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDelete(product)}
                          className="font-bold text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                        >
                          حذف
                        </button>
                      </div>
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