import Link from "next/link";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Product from "@/models/Product";
import Category from "@/models/Category";
import ProductCard from "@/components/ProductCard";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "محصولات فروشگاه | بررسی و خرید آنلاین",
  description:
    "مشاهده، مقایسه و فیلتر محصولات فروشگاه بر اساس دسته‌بندی، قیمت و موجودی انبار",
};

export default async function ProductsArchivePage({ searchParams }) {
  await connectToDatabase();

  const resolvedParams = (await searchParams) || {};
  const searchParam =
    typeof resolvedParams.search === "string"
      ? resolvedParams.search.trim()
      : "";
  const categoryParam =
    typeof resolvedParams.category === "string"
      ? resolvedParams.category.trim()
      : "";
  const availableOnly = resolvedParams.available === "true";
  const discountOnly = resolvedParams.discount === "true";
  const minPriceParam =
    typeof resolvedParams.minPrice === "string"
      ? resolvedParams.minPrice.trim()
      : "";
  const maxPriceParam =
    typeof resolvedParams.maxPrice === "string"
      ? resolvedParams.maxPrice.trim()
      : "";
  const sortParam =
    typeof resolvedParams.sort === "string" ? resolvedParams.sort : "newest";

  // دریافت دسته‌بندی‌های فعال و تبدیل به آبجکت ساده
  const rawCategories = await Category.find({ isActive: { $ne: false } })
    .sort({ name: 1 })
    .lean();
  const categories = JSON.parse(JSON.stringify(rawCategories)).map((cat) => ({
    ...cat,
    _id: String(cat._id || ""),
  }));

  // ساخت کوئری فیلتر محصولات
  const query = { isActive: { $ne: false } };

  if (searchParam) {
    const escapedSearch = searchParam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.$or = [
      { title: { $regex: escapedSearch, $options: "i" } },
      { description: { $regex: escapedSearch, $options: "i" } },
    ];
  }

  let activeCategory = null;
  if (categoryParam) {
    activeCategory =
      categories.find(
        (c) => c.slug === categoryParam || c._id === categoryParam
      ) || null;

    if (activeCategory) {
      query.category = activeCategory._id;
    } else if (mongoose.Types.ObjectId.isValid(categoryParam)) {
      query.category = categoryParam;
    }
  }

  if (availableOnly) {
    query.stock = { $gt: 0 };
  }

  if (discountOnly) {
    query.discountPrice = { $gt: 0 };
  }

  const minPriceNum = Number(minPriceParam);
  const maxPriceNum = Number(maxPriceParam);
  if (
    (minPriceParam && !Number.isNaN(minPriceNum) && minPriceNum > 0) ||
    (maxPriceParam && !Number.isNaN(maxPriceNum) && maxPriceNum > 0)
  ) {
    query.price = {};
    if (minPriceParam && !Number.isNaN(minPriceNum) && minPriceNum > 0) {
      query.price.$gte = minPriceNum;
    }
    if (maxPriceParam && !Number.isNaN(maxPriceNum) && maxPriceNum > 0) {
      query.price.$lte = maxPriceNum;
    }
  }

  // تنظیم مرتب‌سازی
  let sortOption = { createdAt: -1 };
  if (sortParam === "cheapest" || sortParam === "price_asc") {
    sortOption = { price: 1 };
  } else if (sortParam === "expensive" || sortParam === "price_desc") {
    sortOption = { price: -1 };
  } else if (sortParam === "discount") {
    sortOption = { discountPrice: -1, createdAt: -1 };
  }

  // دریافت محصولات و تبدیل کامل به Plain Object برای جلوگیری از خطای Next.js 16
  const rawProducts = await Product.find(query)
    .populate("category")
    .sort(sortOption)
    .lean();

  const populatedProducts = JSON.parse(JSON.stringify(rawProducts)).map(
    (product) => ({
      ...product,
      _id: String(product._id || ""),
      category:
        product.category && typeof product.category === "object"
          ? {
              ...product.category,
              _id: String(product.category._id || ""),
            }
          : product.category
          ? String(product.category)
          : null,
      specifications: Array.isArray(product.specifications)
        ? product.specifications.map((spec) => ({
            key: String(spec.key || ""),
            value: String(spec.value || ""),
            _id: spec._id ? String(spec._id) : "",
          }))
        : [],
    })
  );

  // تابع کمکی برای ساخت لینک فیلترها و مرتب‌سازی
  const buildFilterUrl = (overrides = {}) => {
    const params = new URLSearchParams();
    const merged = {
      search: searchParam,
      category: categoryParam,
      available: availableOnly ? "true" : "",
      discount: discountOnly ? "true" : "",
      minPrice: minPriceParam,
      maxPrice: maxPriceParam,
      sort: sortParam !== "newest" ? sortParam : "",
      ...overrides,
    };

    Object.entries(merged).forEach(([key, val]) => {
      if (val !== undefined && val !== null && String(val).trim() !== "") {
        params.set(key, String(val));
      }
    });

    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  };

  const hasActiveFilters = Boolean(
    searchParam ||
      categoryParam ||
      availableOnly ||
      discountOnly ||
      minPriceParam ||
      maxPriceParam
  );

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* سربرگ صفحه محصولات */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <div className="flex items-center gap-2 text-xs text-gray-400 dark:text-slate-400 mb-1.5">
            <Link
              href="/"
              className="hover:text-blue-600 dark:hover:text-blue-400"
            >
              صفحه اصلی
            </Link>
            <span>/</span>
            <Link
              href="/products"
              className="hover:text-blue-600 dark:hover:text-blue-400"
            >
              محصولات
            </Link>
            {activeCategory && (
              <>
                <span>/</span>
                <span className="text-gray-700 dark:text-slate-200 font-bold">
                  {activeCategory.name}
                </span>
              </>
            )}
          </div>

          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-800 dark:text-white">
            {activeCategory
              ? `محصولات دسته‌بندی «${activeCategory.name}»`
              : searchParam
              ? `نتایج جستجو برای «${searchParam}»`
              : "همه محصولات فروشگاه"}
          </h1>
        </div>

        <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
          {populatedProducts.length.toLocaleString("fa-IR")} کالا
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ستون فیلترهای کناری */}
        <aside className="lg:col-span-3 space-y-5 bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
            <h2 className="font-extrabold text-sm text-gray-800 dark:text-white">
              فیلترهای پیشرفته
            </h2>
            {hasActiveFilters && (
              <Link
                href="/products"
                className="text-xs font-bold text-rose-600 dark:text-rose-400 hover:underline"
              >
                حذف همه
              </Link>
            )}
          </div>

          {/* فیلتر دسته‌بندی‌ها */}
          <div className="space-y-2.5">
            <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400">
              دسته‌بندی محصولات
            </h3>
            <div className="flex flex-col gap-1">
              <Link
                href={buildFilterUrl({ category: "" })}
                className={`px-3 py-2 rounded-xl text-xs font-bold transition ${
                  !categoryParam
                    ? "bg-blue-600 text-white"
                    : "text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
                }`}
              >
                همه دسته‌بندی‌ها
              </Link>

              {categories.map((cat) => {
                const isSelected =
                  categoryParam === cat.slug || categoryParam === cat._id;

                return (
                  <Link
                    key={cat._id}
                    href={buildFilterUrl({ category: cat.slug || cat._id })}
                    className={`px-3 py-2 rounded-xl text-xs font-bold transition flex items-center justify-between ${
                      isSelected
                        ? "bg-blue-600 text-white"
                        : "text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span>{cat.name}</span>
                    <span className="text-[11px] opacity-75">←</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* فرم فیلتر موجودی، تخفیف و محدوده قیمت */}
          <form
            method="GET"
            action="/products"
            className="space-y-4 pt-3 border-t border-gray-100 dark:border-slate-800"
          >
            {searchParam && (
              <input type="hidden" name="search" value={searchParam} />
            )}
            {categoryParam && (
              <input type="hidden" name="category" value={categoryParam} />
            )}
            {sortParam && sortParam !== "newest" && (
              <input type="hidden" name="sort" value={sortParam} />
            )}

            <div className="space-y-2.5 text-xs">
              <label className="flex items-center gap-2.5 text-gray-700 dark:text-slate-200 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  name="available"
                  value="true"
                  defaultChecked={availableOnly}
                  className="w-4 h-4 rounded text-blue-600 border-gray-300 dark:border-slate-600"
                />
                <span>فقط کالاهای موجود در انبار</span>
              </label>

              <label className="flex items-center gap-2.5 text-gray-700 dark:text-slate-200 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  name="discount"
                  value="true"
                  defaultChecked={discountOnly}
                  className="w-4 h-4 rounded text-blue-600 border-gray-300 dark:border-slate-600"
                />
                <span>فقط کالاهای تخفیف‌دار</span>
              </label>
            </div>

            <div className="space-y-2 pt-2 border-t border-gray-100 dark:border-slate-800">
              <span className="block text-xs font-bold text-gray-500 dark:text-slate-400">
                محدوده قیمت (تومان)
              </span>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  name="minPrice"
                  min="0"
                  dir="ltr"
                  defaultValue={minPriceParam}
                  placeholder="از قیمت..."
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <input
                  type="number"
                  name="maxPrice"
                  min="0"
                  dir="ltr"
                  defaultValue={maxPriceParam}
                  placeholder="تا قیمت..."
                  className="w-full px-3 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
            >
              اعمال فیلترها
            </button>
          </form>
        </aside>

        {/* ستون اصلی: نوار مرتب‌سازی و شبکه محصولات */}
        <div className="lg:col-span-9 space-y-5">
          {/* نوار مرتب‌سازی */}
          <div className="bg-white dark:bg-slate-900 px-5 py-3.5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs transition-colors">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-gray-400 dark:text-slate-400 font-medium ml-1">
                مرتب‌سازی بر اساس:
              </span>
              {[
                { key: "newest", label: "جدیدترین‌ها" },
                { key: "cheapest", label: "ارزان‌ترین" },
                { key: "expensive", label: "گران‌ترین" },
                { key: "discount", label: "پیشنهادهای تخفیف‌دار" },
              ].map((tab) => (
                <Link
                  key={tab.key}
                  href={buildFilterUrl({
                    sort: tab.key === "newest" ? "" : tab.key,
                  })}
                  className={`px-3 py-1.5 rounded-xl font-bold transition ${
                    sortParam === tab.key
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300 hover:bg-gray-200 dark:hover:bg-slate-700"
                  }`}
                >
                  {tab.label}
                </Link>
              ))}
            </div>

            {searchParam && (
              <Link
                href={buildFilterUrl({ search: "" })}
                className="px-3 py-1 rounded-lg bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold"
              >
                جستجو: {searchParam} ✕
              </Link>
            )}
          </div>

          {/* شبکه نمایش محصولات */}
          {populatedProducts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-gray-100 dark:border-slate-800 text-center space-y-3 transition-colors">
              <h2 className="text-base font-extrabold text-gray-800 dark:text-white">
                محصولی با این مشخصات یافت نشد
              </h2>
              <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
                می‌توانید فیلترهای انتخاب‌شده را تغییر دهید یا همه کالاهای فروشگاه را مشاهده کنید.
              </p>
              <div className="pt-2">
                <Link
                  href="/products"
                  className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
                >
                  نمایش همه محصولات ←
                </Link>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {populatedProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}