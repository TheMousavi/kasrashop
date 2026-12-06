import Link from "next/link";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/mongodb";
import Product from "@/models/Product";
import Category from "@/models/Category";
import Setting from "@/models/Setting";
import ProductCard from "@/components/ProductCard";
import PriceRangeFilter from "@/components/PriceRangeFilter";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "محصولات فروشگاه | بررسی و خرید آنلاین",
  description:
    "مشاهده، مقایسه و فیلتر محصولات فروشگاه بر اساس دسته‌بندی، برند، رنگ، قیمت و موجودی انبار",
};

const COLOR_HEX_MAP = {
  مشکی: "#111827",
  سیاه: "#111827",
  سفید: "#ffffff",
  نقره‌ای: "#cbd5e1",
  طوسی: "#94a3b8",
  خاکستری: "#64748b",
  آبی: "#2563eb",
  سرمه‌ای: "#1e3a8a",
  قرمز: "#dc2626",
  سبز: "#16a34a",
  زرد: "#eab308",
  نارنجی: "#f97316",
  بنفش: "#7c3aed",
  صورتی: "#ec4899",
  طلایی: "#d97706",
  قهوه‌ای: "#78350f",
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
  const brandParam =
    typeof resolvedParams.brand === "string"
      ? resolvedParams.brand.trim()
      : "";
  const colorParam =
    typeof resolvedParams.color === "string"
      ? resolvedParams.color.trim()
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

  // دریافت تنظیمات، دسته‌بندی‌ها و متادیتای قیمت/برند/رنگ محصولات فعال
  const [setting, rawCategories, metaProducts] = await Promise.all([
    Setting.findOne({}).lean().catch(() => null),
    Category.find({ isActive: { $ne: false } })
      .sort({ name: 1 })
      .lean(),
    Product.find({ isActive: { $ne: false } })
      .select("price brand color colors specifications")
      .lean(),
  ]);

  const siteName = setting?.siteName || "KasraShop";

  const categories = JSON.parse(JSON.stringify(rawCategories)).map((cat) => ({
    ...cat,
    _id: String(cat._id || ""),
  }));

  // محاسبه سقف قیمتی فروشگاه و استخراج خودکار برندها و رنگ‌ها
  let storeMaxPrice = 0;
  const brandSet = new Set();
  const colorSet = new Set();

  metaProducts.forEach((item) => {
    const p = Number(item.price || 0);
    if (p > storeMaxPrice) storeMaxPrice = p;

    if (item.brand && String(item.brand).trim()) {
      brandSet.add(String(item.brand).trim());
    }
    if (item.color && String(item.color).trim()) {
      colorSet.add(String(item.color).trim());
    }
    if (Array.isArray(item.colors)) {
      item.colors.forEach((c) => {
        if (c && String(c).trim()) colorSet.add(String(c).trim());
      });
    }
    if (Array.isArray(item.specifications)) {
      item.specifications.forEach((spec) => {
        const key = String(spec.key || "").trim();
        const val = String(spec.value || "").trim();
        if (!val) return;
        if (/^(برند|brand)$/i.test(key)) {
          brandSet.add(val);
        }
        if (/^(رنگ|رنگ‌بندی|color)$/i.test(key)) {
          val
            .split(/[،,/-]/)
            .map((part) => part.trim())
            .filter(Boolean)
            .forEach((c) => colorSet.add(c));
        }
      });
    }
  });

  const sliderMaxLimit = storeMaxPrice > 0 ? storeMaxPrice : 50000000;

  const availableBrands = Array.from(brandSet).sort((a, b) =>
    a.localeCompare(b, "fa")
  );
  const availableColors =
    colorSet.size > 0
      ? Array.from(colorSet)
      : ["مشکی", "سفید", "نقره‌ای", "آبی", "قرمز", "سبز"];

  // ساخت کوئری ترکیبی فیلتر محصولات
  const query = { isActive: { $ne: false } };
  const andConditions = [];

  if (searchParam) {
    const escapedSearch = searchParam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    andConditions.push({
      $or: [
        { title: { $regex: escapedSearch, $options: "i" } },
        { description: { $regex: escapedSearch, $options: "i" } },
        { brand: { $regex: escapedSearch, $options: "i" } },
      ],
    });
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

  if (brandParam) {
    const escapedBrand = brandParam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    andConditions.push({
      $or: [
        { brand: { $regex: `^${escapedBrand}$`, $options: "i" } },
        {
          specifications: {
            $elemMatch: {
              key: { $regex: "^(برند|brand)$", $options: "i" },
              value: { $regex: `^${escapedBrand}$`, $options: "i" },
            },
          },
        },
      ],
    });
  }

  if (colorParam) {
    const escapedColor = colorParam.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    andConditions.push({
      $or: [
        { color: { $regex: escapedColor, $options: "i" } },
        { colors: { $regex: escapedColor, $options: "i" } },
        {
          specifications: {
            $elemMatch: {
              key: { $regex: "^(رنگ|رنگ‌بندی|color)$", $options: "i" },
              value: { $regex: escapedColor, $options: "i" },
            },
          },
        },
      ],
    });
  }

  if (andConditions.length > 0) {
    query.$and = andConditions;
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

  // دریافت محصولات و تبدیل به Plain Object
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

  // ساخت لینک‌های ترکیبی فیلتر و مرتب‌سازی
  const buildFilterUrl = (overrides = {}) => {
    const params = new URLSearchParams();
    const merged = {
      search: searchParam,
      category: categoryParam,
      brand: brandParam,
      color: colorParam,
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
      brandParam ||
      colorParam ||
      availableOnly ||
      discountOnly ||
      minPriceParam ||
      maxPriceParam
  );

  // ساخت مراحل مسیر ناوبری (Breadcrumb)
  const breadcrumbTrail = [
    { label: `فروشگاه اینترنتی ${siteName}`, href: "/" },
  ];

  const hasSubStep = Boolean(
    activeCategory ||
      brandParam ||
      colorParam ||
      searchParam ||
      discountOnly ||
      availableOnly
  );

  if (!hasSubStep) {
    breadcrumbTrail.push({ label: "محصولات", href: null });
  } else {
    breadcrumbTrail.push({ label: "محصولات", href: "/products" });

    if (activeCategory) {
      breadcrumbTrail.push({
        label: activeCategory.name,
        href:
          brandParam || colorParam || searchParam
            ? `/products?category=${encodeURIComponent(
                activeCategory.slug || activeCategory._id
              )}`
            : null,
      });
    }

    if (brandParam) {
      breadcrumbTrail.push({
        label: `برند ${brandParam}`,
        href: null,
      });
    } else if (colorParam) {
      breadcrumbTrail.push({
        label: `رنگ ${colorParam}`,
        href: null,
      });
    } else if (searchParam) {
      breadcrumbTrail.push({ label: searchParam, href: null });
    } else if (!activeCategory && discountOnly) {
      breadcrumbTrail.push({ label: "کالاهای تخفیف‌دار", href: null });
    } else if (!activeCategory && availableOnly) {
      breadcrumbTrail.push({ label: "کالاهای موجود در انبار", href: null });
    }
  }

  return (
    <div dir="rtl" className="w-full space-y-4 text-start">
      {/* مسیر طی‌شده کاربر (Breadcrumb) بالای باکس فیلتر */}
      <nav
        aria-label="مسیر صفحه"
        className="flex flex-wrap items-center gap-2 text-xs text-gray-500 dark:text-slate-400 px-1"
      >
        {breadcrumbTrail.map((crumb, index) => {
          const isLast = index === breadcrumbTrail.length - 1;
          return (
            <div key={index} className="flex items-center gap-2">
              {index > 0 && (
                <span className="text-gray-300 dark:text-slate-600 select-none">
                  /
                </span>
              )}
              {crumb.href && !isLast ? (
                <Link
                  href={crumb.href}
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition-colors"
                >
                  {crumb.label}
                </Link>
              ) : (
                <span className="font-bold text-gray-800 dark:text-slate-100">
                  {crumb.label}
                </span>
              )}
            </div>
          );
        })}
      </nav>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* ستون فیلترهای کناری (بدون اسکرول داخلی و چسبان هنگام اسکرول صفحه) */}
        <aside className="lg:col-span-3 lg:sticky lg:top-24 space-y-4 bg-white dark:bg-slate-900 p-4 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-2.5">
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

          {/* ۱. فیلتر دسته‌بندی‌ها */}
          <div className="space-y-2">
            <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400">
              دسته‌بندی محصولات
            </h3>
            <div className="flex flex-col gap-1">
              <Link
                href={buildFilterUrl({ category: "" })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition ${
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
                    className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center justify-between ${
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

          {/* ۲. فیلتر برند */}
          {availableBrands.length > 0 && (
            <div className="space-y-2 pt-3 border-t border-gray-100 dark:border-slate-800">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400">
                  برند سازنده
                </h3>
                {brandParam && (
                  <Link
                    href={buildFilterUrl({ brand: "" })}
                    className="text-[11px] text-rose-500 hover:underline"
                  >
                    حذف
                  </Link>
                )}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {availableBrands.map((brand) => {
                  const isSelected =
                    brandParam.toLowerCase() === brand.toLowerCase();
                  return (
                    <Link
                      key={brand}
                      href={buildFilterUrl({
                        brand: isSelected ? "" : brand,
                      })}
                      className={`px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                        isSelected
                          ? "bg-blue-600 border-blue-600 text-white"
                          : "bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-blue-400"
                      }`}
                    >
                      {brand}
                    </Link>
                  );
                })}
              </div>
            </div>
          )}

          {/* ۳. فیلتر رنگ */}
          <div className="space-y-2 pt-3 border-t border-gray-100 dark:border-slate-800">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-bold text-gray-500 dark:text-slate-400">
                رنگ محصول
              </h3>
              {colorParam && (
                <Link
                  href={buildFilterUrl({ color: "" })}
                  className="text-[11px] text-rose-500 hover:underline"
                >
                  حذف
                </Link>
              )}
            </div>

            <div className="flex flex-wrap gap-1.5">
              {availableColors.map((color) => {
                const isSelected =
                  colorParam.toLowerCase() === color.toLowerCase();
                const dotColor = COLOR_HEX_MAP[color] || "#3b82f6";

                return (
                  <Link
                    key={color}
                    href={buildFilterUrl({
                      color: isSelected ? "" : color,
                    })}
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                      isSelected
                        ? "bg-blue-600 border-blue-600 text-white"
                        : "bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200 hover:border-blue-400"
                    }`}
                  >
                    <span
                      className="w-3 h-3 rounded-full border border-black/20 dark:border-white/30 shrink-0"
                      style={{ backgroundColor: dotColor }}
                    />
                    <span>{color}</span>
                  </Link>
                );
              })}
            </div>
          </div>

          {/* ۴. اسلایدر محدوده قیمتی + فیلتر موجودی و تخفیف */}
          <form method="GET" action="/products" className="space-y-3">
            {searchParam && (
              <input type="hidden" name="search" value={searchParam} />
            )}
            {categoryParam && (
              <input type="hidden" name="category" value={categoryParam} />
            )}
            {brandParam && (
              <input type="hidden" name="brand" value={brandParam} />
            )}
            {colorParam && (
              <input type="hidden" name="color" value={colorParam} />
            )}
            {sortParam && sortParam !== "newest" && (
              <input type="hidden" name="sort" value={sortParam} />
            )}

            {/* باکس اسلایدر محدوده قیمت */}
            <PriceRangeFilter
              minLimit={0}
              maxLimit={sliderMaxLimit}
              initialMin={minPriceParam}
              initialMax={maxPriceParam}
            />

            <div className="space-y-2 pt-3 border-t border-gray-100 dark:border-slate-800 text-xs">
              <label className="flex items-center gap-2 text-gray-700 dark:text-slate-200 font-medium cursor-pointer">
                <input
                  type="checkbox"
                  name="available"
                  value="true"
                  defaultChecked={availableOnly}
                  className="w-4 h-4 rounded text-blue-600 border-gray-300 dark:border-slate-600"
                />
                <span>فقط کالاهای موجود در انبار</span>
              </label>

              <label className="flex items-center gap-2 text-gray-700 dark:text-slate-200 font-medium cursor-pointer">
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

            <button
              type="submit"
              className="w-full py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition cursor-pointer"
            >
              اعمال فیلترها
            </button>
          </form>
        </aside>

        {/* ستون اصلی: نوار مرتب‌سازی و شبکه محصولات فشرده */}
        <div className="lg:col-span-9 space-y-4">
          {/* نوار مرتب‌سازی و تعداد کالا */}
          <div className="bg-white dark:bg-slate-900 px-4 py-3 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3 text-xs transition-colors">
            <div className="flex flex-wrap items-center gap-1.5">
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

            <div className="flex flex-wrap items-center gap-2">
              {brandParam && (
                <Link
                  href={buildFilterUrl({ brand: "" })}
                  className="px-2.5 py-1 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold"
                >
                  برند: {brandParam} ✕
                </Link>
              )}

              {colorParam && (
                <Link
                  href={buildFilterUrl({ color: "" })}
                  className="px-2.5 py-1 rounded-xl bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 font-bold"
                >
                  رنگ: {colorParam} ✕
                </Link>
              )}

              {searchParam && (
                <Link
                  href={buildFilterUrl({ search: "" })}
                  className="px-2.5 py-1 rounded-xl bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 font-bold"
                >
                  جستجو: {searchParam} ✕
                </Link>
              )}

              <span className="px-3 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300 font-extrabold shrink-0">
                {populatedProducts.length.toLocaleString("fa-IR")} کالا
              </span>
            </div>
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
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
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