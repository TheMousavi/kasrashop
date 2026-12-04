import Link from "next/link";
import WishlistButton from "@/components/WishlistButton";

export default function ProductCard({ product }) {
  const hasDiscount =
    product.discountPrice > 0 && product.discountPrice < product.price;

  const finalPrice = hasDiscount ? product.discountPrice : product.price;

  const discountPercent = hasDiscount
    ? Math.round(((product.price - product.discountPrice) / product.price) * 100)
    : 0;

  const isAvailable = product.stock > 0;

  return (
    <div
      dir="rtl"
      className="group bg-white dark:bg-slate-900 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-blue-200 dark:hover:border-blue-800/80 shadow-xs hover:shadow-md transition-all duration-300 overflow-hidden flex flex-col justify-between text-start"
    >
      {/* بخش بالایی: تصویر، نشان‌ها و دکمه علاقه‌مندی */}
      <div>
        <div className="relative aspect-square bg-gray-50 dark:bg-slate-800/80 overflow-hidden">
          <Link
            href={`/products/${encodeURIComponent(product.slug)}`}
            className="block w-full h-full"
          >
            {product.images?.[0] ? (
              <img
                src={product.images[0]}
                alt={product.title}
                loading="lazy"
                className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-500 ${
                  !isAvailable ? "opacity-60 grayscale" : ""
                }`}
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-gray-400 dark:text-slate-500 text-xs gap-1">
                <span>بدون تصویر</span>
              </div>
            )}
          </Link>

          {/* نشان‌های سمت راست تصویر (تخفیف / ویژه / ناموجود) */}
          <div className="absolute top-3 start-3 z-10 flex flex-col gap-1.5">
            {!isAvailable ? (
              <span className="px-2.5 py-1 rounded-lg bg-gray-800/90 dark:bg-slate-950/90 text-white text-[11px] font-bold">
                ناموجود
              </span>
            ) : (
              hasDiscount && (
                <span className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-[11px] font-extrabold shadow-xs">
                  {discountPercent.toLocaleString("fa-IR")}٪ تخفیف
                </span>
              )
            )}

            {product.isFeatured && isAvailable && (
              <span className="px-2.5 py-1 rounded-lg bg-amber-400 text-slate-950 text-[10px] font-extrabold shadow-xs">
                ★ ویژه
              </span>
            )}
          </div>

          {/* دکمه افزودن به علاقه‌مندی‌ها */}
          <div className="absolute top-3 end-3 z-10">
            <WishlistButton productId={product._id} variant="icon" />
          </div>
        </div>

        {/* دسته‌بندی و عنوان محصول */}
        <div className="p-4 pb-2 space-y-2">
          {product.category?.name && (
            <Link
              href={`/products?category=${product.category.slug}`}
              className="inline-block text-[11px] font-medium text-blue-600 dark:text-blue-400 bg-blue-50 dark:bg-blue-950/60 px-2.5 py-0.5 rounded-full hover:bg-blue-100 dark:hover:bg-blue-950 transition"
            >
              {product.category.name}
            </Link>
          )}

          <Link href={`/products/${encodeURIComponent(product.slug)}`}>
            <h3 className="font-bold text-sm text-gray-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400 transition line-clamp-2 leading-6 min-h-12">
              {product.title}
            </h3>
          </Link>
        </div>
      </div>

      {/* بخش پایینی: قیمت و دکمه مشاهده محصول */}
      <div className="p-4 pt-2 border-t border-gray-100 dark:border-slate-800/80 space-y-3">
        <div className="flex items-end justify-between min-h-11">
          {isAvailable ? (
            <div className="space-y-0.5">
              {hasDiscount && (
                <div className="text-xs text-gray-400 dark:text-slate-400 line-through">
                  {product.price.toLocaleString("fa-IR")} تومان
                </div>
              )}
              <div className="flex items-baseline gap-1">
                <span className="font-extrabold text-base text-gray-900 dark:text-white">
                  {finalPrice.toLocaleString("fa-IR")}
                </span>
                <span className="text-xs text-gray-500 dark:text-slate-300">
                  تومان
                </span>
              </div>
            </div>
          ) : (
            <span className="text-xs font-medium text-gray-400 dark:text-slate-400">
              اتمام موجودی انبار
            </span>
          )}

          {isAvailable && product.stock <= 3 && (
            <span className="text-[10px] font-bold text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/50 px-2 py-0.5 rounded-md">
              تنها {product.stock.toLocaleString("fa-IR")} عدد
            </span>
          )}
        </div>

        <Link
          href={`/products/${encodeURIComponent(product.slug)}`}
          className={`block w-full text-center py-2.5 rounded-xl text-xs font-bold transition ${
            isAvailable
              ? "bg-blue-50 hover:bg-blue-600 text-blue-600 hover:text-white dark:bg-slate-800 dark:hover:bg-blue-600 dark:text-slate-200 dark:hover:text-white"
              : "bg-gray-100 dark:bg-slate-800/60 text-gray-500 dark:text-slate-400 hover:bg-gray-200 dark:hover:bg-slate-800"
          }`}
        >
          {isAvailable ? "مشاهده و خرید" : "مشاهده جزئیات"}
        </Link>
      </div>
    </div>
  );
}