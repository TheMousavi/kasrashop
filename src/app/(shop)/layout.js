import Link from "next/link";
import Navbar from "@/components/Navbar";
import { connectToDatabase } from "@/lib/mongodb";
import Setting from "@/models/Setting";

export default async function ShopLayout({ children }) {
  let setting = null;

  try {
    await connectToDatabase();
    setting = await Setting.findOne({}).lean();
  } catch {
    setting = null;
  }

  const siteName = setting?.siteName || "KasraShop";
  const siteDescription =
    setting?.siteDescription ||
    "فروشگاه اینترنتی مدرن و منعطف با ارسال سریع، تضمین اصالت کالا و پشتیبانی پاسخ‌گو.";
  const topBarText =
    setting?.announcementText || setting?.topBarText || "";
  const isTopBarActive =
    setting?.isAnnouncementActive !== undefined
      ? Boolean(setting.isAnnouncementActive && topBarText)
      : Boolean(topBarText);

  const contactPhone = setting?.phone || setting?.contactPhone || "۰۲۱-۱۲۳۴۵۶۷۸";
  const contactEmail =
    setting?.email || setting?.contactEmail || "info@kasrashop.ir";
  const contactAddress =
    setting?.address || setting?.contactAddress || "تهران، خیابان ولیعصر";

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full flex flex-col bg-gray-50 text-gray-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300 text-start"
    >
      {/* نوار اطلاع‌رسانی بالای سایت (در صورت فعال بودن در تنظیمات ادمین) */}
      {isTopBarActive && (
        <div className="w-full bg-gradient-to-l from-blue-700 via-indigo-700 to-blue-800 text-white text-xs font-medium py-2 px-4 text-center">
          {topBarText}
        </div>
      )}

      {/* منوی اصلی فروشگاه */}
      <Navbar />

      {/* محتوای تمام‌عرض صفحات فروشگاه */}
      <main className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6">
        {children}
      </main>

      {/* فوتر فروشگاه با پشتیبانی کامل از حالت تاریک */}
      <footer className="w-full bg-white dark:bg-slate-900 border-t border-gray-200 dark:border-slate-800 text-gray-600 dark:text-slate-300 mt-14 transition-colors duration-300">
        <div className="w-full px-4 sm:px-6 lg:px-8 py-10 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* ستون معرفی فروشگاه */}
          <div className="space-y-3 lg:col-span-2">
            <Link
              href="/"
              className="inline-block text-xl font-extrabold text-blue-600 dark:text-blue-400"
            >
              {siteName}
            </Link>
            <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 leading-relaxed max-w-xl">
              {siteDescription}
            </p>
          </div>

          {/* ستون دسترسی سریع */}
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-gray-800 dark:text-white">
              دسترسی سریع
            </h3>
            <ul className="space-y-2 text-xs">
              <li>
                <Link
                  href="/"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition"
                >
                  صفحه اصلی فروشگاه
                </Link>
              </li>
              <li>
                <Link
                  href="/products"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition"
                >
                  همه محصولات
                </Link>
              </li>
              <li>
                <Link
                  href="/products?sort=bestselling"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition"
                >
                  پرفروش‌ترین کالاها
                </Link>
              </li>
              <li>
                <Link
                  href="/cart"
                  className="hover:text-blue-600 dark:hover:text-blue-400 transition"
                >
                  سبد خرید
                </Link>
              </li>
            </ul>
          </div>

          {/* ستون ارتباط با ما */}
          <div className="space-y-3">
            <h3 className="font-bold text-sm text-gray-800 dark:text-white">
              ارتباط با پشتیبانی
            </h3>
            <ul className="space-y-2 text-xs text-gray-500 dark:text-slate-400">
              <li>تلفن پشتیبانی: {contactPhone}</li>
              <li className="font-mono">ایمیل: {contactEmail}</li>
              <li>نشانی: {contactAddress}</li>
            </ul>
          </div>
        </div>

        <div className="w-full border-t border-gray-100 dark:border-slate-800/80 py-4 px-4 sm:px-6 lg:px-8 text-center text-xs text-gray-400 dark:text-slate-500">
          تمامی حقوق مادی و معنوی این وب‌سایت متعلق به فروشگاه اینترنتی {siteName} است.
        </div>
      </footer>
    </div>
  );
}