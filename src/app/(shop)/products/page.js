import Link from "next/link";
import { connectToDatabase } from "@/lib/mongodb";
import Category from "@/models/Category";
import Product from "@/models/Product";
import ProductCard from "@/components/ProductCard";

export const dynamic = "force-dynamic";

const ITEMS_PER_PAGE = 12;

const SORT_OPTIONS = [
  { key: "newest", label: "جدیدترین" },
  { key: "bestselling", label: "پرفروش‌ترین" },
  { key: "cheapest", label: "ارزان‌ترین" },
  { key: "expensive", label: "گران‌ترین" },
];

function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

// تولید شماره صفحات قابل نمایش (همراه با ... برای تعداد صفحات زیاد)
function getVisiblePages(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, i) => i + 1);
  }

  if (currentPage <= 3) {
    return [1, 2, 3, 4, "...", totalPages];
  }

  if (currentPage >= totalPages - 2) {
    return [1, "...", totalPages - 3, totalPages - 2, totalPages - 1, totalPages];
  }

  return [
    1,
    "...",
    currentPage - 1,
    currentPage,
    currentPage + 1,
    "...",
    totalPages,
  ];
}

export async function generateMetadata({ searchParams }) {
  const resolvedParams = await searchParams;
  const categorySlug = resolvedParams?.category || "";
  const searchQuery = resolvedParams?.q || "";

  await connectToDatabase();

  if (categorySlug) {
    const category = await Category.findOne({ slug: categorySlug }).lean();
    if (category) {
      return {
        title: `خرید محصولات دسته‌بندی ${category.name}`,
        description:
          category.description ||
          `مشاهده لیست قیمت و خرید آنلاین انواع محصولات ${category.name} در فروشگاه KasraShop`,
      };
    }
  }

  if (searchQuery.trim()) {
    return {
      title: `نتایج جستجو برای «${searchQuery.trim()}»`,
      description: `نتایج جستجوی محصولات مرتبط با ${searchQuery.trim()}`,
    };
  }

  return {
    title: "همه محصولات فروشگاه",
    description: "مشاهده و مقایسه جدیدترین محصولات همراه با مشخصات فنی کامل",
  };
}

export default async function ProductsArchivePage({ searchParams }) {
  const resolvedParams = await searchParams;
  const selectedCategorySlug = resolvedParams?.category || "";
  const searchQuery = resolvedParams?.q || "";
  const onlyAvailable = resolvedParams?.available === "true";
  const currentSort = SORT_OPTIONS.some((s) => s.key === resolvedParams?.sort)
    ? resolvedParams.sort
    : "newest";

  const requestedPage = parseInt(resolvedParams?.page || "1", 10);
  const currentPage = Number.isNaN(requestedPage) || requestedPage < 1 ? 1 : requestedPage;

  await connectToDatabase();

  const categories = await Category.find({ isActive: true })
    .sort({ name: 1 })
    .lean();

  // ساخت شرط‌های فیلتر دیتابیس
  const matchStage = { isActive: true };

  if (selectedCategorySlug) {
    const activeCat = categories.find((c) => c.slug === selectedCategorySlug);
    if (activeCat) {
      matchStage.category = activeCat._id;
    }
  }

  if (searchQuery.trim()) {
    matchStage.title = {
      $regex: escapeRegex(searchQuery.trim()),
      $options: "i",
    };
  }

  if (onlyAvailable) {
    matchStage.stock = { $gt: 0 };
  }

  // تعیین ترتیب مرتب‌سازی
  let sortStage = { createdAt: -1 };
  if (currentSort === "cheapest") {
    sortStage = { effectivePrice: 1, createdAt: -1 };
  } else if (currentSort === "expensive") {
    sortStage = { effectivePrice: -1, createdAt: -1 };
  } else if (currentSort === "bestselling") {
    sortStage = { soldCount: -1, createdAt: -1 };
  }

  const skip = (currentPage - 1) * ITEMS_PER_PAGE;

  // اجرای همزمان محاسبه قیمت نهایی (با احتساب تخفیف)، شمارش کل و صفحه‌بندی
  const aggregationResult = await Product.aggregate([
    { $match: matchStage },
    {
      $addFields: {
        effectivePrice: {
          $cond: {
            if: {
              $and: [
                { $gt: ["$discountPrice", 0] },
                { $lt: ["$discountPrice", "$price"] },
              ],
            },
            then: "$discountPrice",
            else: "$price",
          },
        },
      },
    },
    { $sort: sortStage },
    {
      $facet: {
        metadata: [{ $count: "totalCount" }],
        data: [{ $skip: skip }, { $limit: ITEMS_PER_PAGE }],
      },
    },
  ]);

  const totalCount = aggregationResult[0]?.metadata[0]?.totalCount || 0;
  const totalPages = Math.max(1, Math.ceil(totalCount / ITEMS_PER_PAGE));
  const rawProducts = aggregationResult[0]?.data || [];

  const populatedProducts = await Product.populate(rawProducts, {
    path: "category",
    select: "name slug",
  });

  // تابع کمکی برای ساخت لینک‌ها با حفظ تمام فیلترهای فعلی
  const buildFilterUrl = (overrides = {}) => {
    const params = new URLSearchParams();

    const nextCategory =
      overrides.category !== undefined ? overrides.category : selectedCategorySlug;
    const nextSearch =
      overrides.q !== undefined ? overrides.q : searchQuery.trim();
    const nextAvailable =
      overrides.available !== undefined ? overrides.available : onlyAvailable;
    const nextSort =
      overrides.sort !== undefined ? overrides.sort : currentSort;
    const nextPage = overrides.page !== undefined ? overrides.page : 1;

    if (nextCategory) params.set("category", nextCategory);
    if (nextSearch) params.set("q", nextSearch);
    if (nextAvailable) params.set("available", "true");
    if (nextSort && nextSort !== "newest") params.set("sort", nextSort);
    if (nextPage > 1) params.set("page", String(nextPage));

    const queryString = params.toString();
    return queryString ? `/products?${queryString}` : "/products";
  };

  const visiblePages = getVisiblePages(currentPage, totalPages);

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* هدر صفحه محصولات */}
      <div className="bg-white p-6 rounded-2xl border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">محصولات فروشگاه</h1>
          <p className="text-sm text-gray-500 mt-1">
            جستجو، فیلتر و مقایسه میان کالاهای موجود در KasraShop
          </p>
        </div>
        <span className="text-xs font-medium px-3.5 py-1.5 rounded-full bg-blue-50 text-blue-700">
          مجموع: {totalCount.toLocaleString("fa-IR")} محصول
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* ستون راست (۳ ستون): فیلترها */}
        <aside className="lg:col-span-3 bg-white p-5 rounded-2xl border border-gray-100 shadow-sm space-y-6">
          {/* فرم جستجو */}
          <form action="/products" method="GET" className="space-y-3">
            {selectedCategorySlug && (
              <input type="hidden" name="category" value={selectedCategorySlug} />
            )}
            {onlyAvailable && <input type="hidden" name="available" value="true" />}
            {currentSort !== "newest" && (
              <input type="hidden" name="sort" value={currentSort} />
            )}

            <label className="block text-sm font-bold text-gray-800">
              جستجو در محصولات
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                name="q"
                defaultValue={searchQuery}
                placeholder="نام کالا..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                className="px-3.5 py-2 bg-blue-600 text-white text-xs font-medium rounded-lg hover:bg-blue-700 transition cursor-pointer shrink-0"
              >
                بگرد
              </button>
            </div>
          </form>

          {/* فیلتر دسته‌بندی‌ها */}
          <div className="space-y-2 border-t border-gray-100 pt-4">
            <h2 className="text-sm font-bold text-gray-800 mb-2">دسته‌بندی‌ها</h2>
            <ul className="space-y-1.5 text-sm">
              <li>
                <Link
                  href={buildFilterUrl({ category: "", page: 1 })}
                  className={`block px-3 py-2 rounded-lg transition ${
                    !selectedCategorySlug
                      ? "bg-blue-50 text-blue-600 font-semibold"
                      : "text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  همه دسته‌بندی‌ها
                </Link>
              </li>
              {categories.map((cat) => (
                <li key={cat._id.toString()}>
                  <Link
                    href={buildFilterUrl({ category: cat.slug, page: 1 })}
                    className={`block px-3 py-2 rounded-lg transition ${
                      selectedCategorySlug === cat.slug
                        ? "bg-blue-50 text-blue-600 font-semibold"
                        : "text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {cat.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          {/* فیلتر کالاهای موجود */}
          <div className="border-t border-gray-100 pt-4">
            <Link
              href={buildFilterUrl({ available: !onlyAvailable, page: 1 })}
              className="flex items-center justify-between text-sm text-gray-700"
            >
              <span>فقط کالاهای موجود</span>
              <span
                className={`w-10 h-5 rounded-full p-0.5 transition flex items-center ${
                  onlyAvailable ? "bg-blue-600 justify-end" : "bg-gray-300 justify-start"
                }`}
              >
                <span className="w-4 h-4 rounded-full bg-white shadow" />
              </span>
            </Link>
          </div>

          {/* دکمه پاک کردن همه فیلترها در صورت فعال بودن */}
          {(selectedCategorySlug || searchQuery || onlyAvailable) && (
            <div className="border-t border-gray-100 pt-4">
              <Link
                href="/products"
                className="block w-full text-center py-2 px-3 rounded-xl bg-gray-100 hover:bg-gray-200 text-xs font-medium text-gray-700 transition"
              >
                حذف همه فیلترها
              </Link>
            </div>
          )}
        </aside>

        {/* ستون چپ (۹ ستون): نوار مرتب‌سازی + شبکه محصولات + صفحه‌بندی */}
        <div className="lg:col-span-9 space-y-5">
          {/* نوار مرتب‌سازی پیشرفته */}
          <div className="bg-white px-5 py-3.5 rounded-2xl border border-gray-100 shadow-sm flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2 text-xs">
              <span className="font-bold text-gray-700 me-1">مرتب‌سازی:</span>
              {SORT_OPTIONS.map((option) => {
                const isActive = currentSort === option.key;
                return (
                  <Link
                    key={option.key}
                    href={buildFilterUrl({ sort: option.key, page: 1 })}
                    className={`px-3 py-1.5 rounded-xl font-medium transition ${
                      isActive
                        ? "bg-blue-600 text-white shadow-xs"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    {option.label}
                  </Link>
                );
              })}
            </div>

            {totalPages > 1 && (
              <span className="text-xs text-gray-400">
                صفحه {currentPage.toLocaleString("fa-IR")} از{" "}
                {totalPages.toLocaleString("fa-IR")}
              </span>
            )}
          </div>

          {/* شبکه نمایش محصولات */}
          {populatedProducts.length === 0 ? (
            <div className="bg-white p-12 rounded-2xl border border-gray-100 text-center space-y-3">
              <p className="text-gray-500 text-sm">
                محصولی مطابق با فیلترهای انتخابی شما یافت نشد.
              </p>
              <Link
                href="/products"
                className="inline-block text-xs text-blue-600 hover:underline font-medium"
              >
                پاک کردن فیلترها و نمایش همه کالاها
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {populatedProducts.map((product) => (
                <ProductCard
                  key={product._id.toString()}
                  product={{
                    ...product,
                    _id: product._id.toString(),
                    category: product.category
                      ? {
                          _id: product.category._id.toString(),
                          name: product.category.name,
                          slug: product.category.slug,
                        }
                      : null,
                  }}
                />
              ))}
            </div>
          )}

          {/* کنترل‌های صفحه‌بندی (Pagination) */}
          {totalPages > 1 && (
            <nav
              aria-label="صفحه‌بندی محصولات"
              className="bg-white p-4 rounded-2xl border border-gray-100 shadow-sm flex flex-wrap items-center justify-center gap-2 text-xs font-medium"
            >
              {/* دکمه صفحه قبل */}
              {currentPage > 1 ? (
                <Link
                  href={buildFilterUrl({ page: currentPage - 1 })}
                  className="px-3.5 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition"
                >
                  → صفحه قبل
                </Link>
              ) : (
                <span className="px-3.5 py-2 rounded-xl border border-gray-100 text-gray-300 cursor-not-allowed">
                  → صفحه قبل
                </span>
              )}

              {/* شماره صفحات */}
              <div className="flex items-center gap-1.5">
                {visiblePages.map((pageItem, index) =>
                  pageItem === "..." ? (
                    <span
                      key={`ellipsis-${index}`}
                      className="px-2 py-1.5 text-gray-400"
                    >
                      ...
                    </span>
                  ) : (
                    <Link
                      key={pageItem}
                      href={buildFilterUrl({ page: pageItem })}
                      className={`min-w-9 h-9 px-2.5 rounded-xl flex items-center justify-center transition ${
                        currentPage === pageItem
                          ? "bg-blue-600 text-white font-bold shadow-xs"
                          : "border border-gray-200 text-gray-700 hover:bg-gray-50"
                      }`}
                    >
                      {pageItem.toLocaleString("fa-IR")}
                    </Link>
                  )
                )}
              </div>

              {/* دکمه صفحه بعد */}
              {currentPage < totalPages ? (
                <Link
                  href={buildFilterUrl({ page: currentPage + 1 })}
                  className="px-3.5 py-2 rounded-xl border border-gray-200 text-gray-700 hover:bg-gray-50 transition"
                >
                  صفحه بعد ←
                </Link>
              ) : (
                <span className="px-3.5 py-2 rounded-xl border border-gray-100 text-gray-300 cursor-not-allowed">
                  صفحه بعد ←
                </span>
              )}
            </nav>
          )}
        </div>
      </div>
    </div>
  );
}