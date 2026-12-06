"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import ThemeToggle from "@/components/ThemeToggle";

const ADMIN_LINKS = [
  { href: "/admin", label: "داشبورد مدیریت" },
  { href: "/admin/products", label: "مدیریت محصولات" },
  { href: "/admin/categories", label: "دسته‌بندی‌ها" },
  { href: "/admin/orders", label: "مدیریت سفارش‌ها" },
  { href: "/admin/coupons", label: "کدهای تخفیف" },
  { href: "/admin/users", label: "مدیریت کاربران" },
  { href: "/admin/slides", label: "اسلایدر اطلاعیه‌ها" },
  { href: "/admin/settings", label: "تنظیمات فروشگاه" },
];

export default function AdminLayout({ children }) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  useEffect(() => {
    setMobileMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (status === "unauthenticated") {
      router.push("/login?callbackUrl=/admin");
    } else if (status === "authenticated" && session?.user?.role !== "ADMIN") {
      router.push("/");
    }
  }, [status, session, router]);

  if (status === "loading" || session?.user?.role !== "ADMIN") {
    return (
      <div
        dir="rtl"
        className="min-h-screen w-full bg-gray-50 dark:bg-slate-950 text-gray-700 dark:text-slate-200 flex items-center justify-center text-sm"
      >
        در حال بررسی دسترسی مدیریت...
      </div>
    );
  }

  return (
    <div
      dir="rtl"
      className="min-h-screen w-full flex bg-gray-50 text-gray-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300 text-start"
    >
      {/* سایدبار دسکتاپ */}
      <aside className="hidden lg:flex lg:flex-col w-64 shrink-0 bg-white dark:bg-slate-900 border-e border-gray-200 dark:border-slate-800 p-5 justify-between transition-colors">
        <div className="space-y-6">
          <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-4">
            <Link
              href="/admin"
              className="text-xl font-extrabold text-blue-600 dark:text-blue-400"
            >
              پنل KasraShop
            </Link>
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
              مدیریت
            </span>
          </div>

          <nav className="flex flex-col gap-1.5 text-sm">
            {ADMIN_LINKS.map((item) => {
              const isActive =
                item.href === "/admin"
                  ? pathname === "/admin"
                  : pathname?.startsWith(item.href);

              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3.5 py-2.5 rounded-xl font-medium transition ${
                    isActive
                      ? "bg-blue-600 text-white font-bold shadow-xs"
                      : "text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="pt-4 border-t border-gray-100 dark:border-slate-800 space-y-2 text-xs">
          <Link
            href="/"
            className="flex items-center justify-center w-full py-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-100 font-bold transition"
          >
            مشاهده ویترین فروشگاه ←
          </Link>
        </div>
      </aside>

      {/* منوی کشویی موبایل */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setMobileMenuOpen(false)}
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
          />
          <aside className="relative z-10 w-64 bg-white dark:bg-slate-900 border-e border-gray-200 dark:border-slate-800 p-5 flex flex-col justify-between">
            <div className="space-y-5">
              <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
                <span className="font-extrabold text-blue-600 dark:text-blue-400">
                  مدیریت فروشگاه
                </span>
                <button
                  type="button"
                  onClick={() => setMobileMenuOpen(false)}
                  className="text-gray-500 dark:text-slate-400 text-lg cursor-pointer"
                >
                  ✕
                </button>
              </div>
              <nav className="flex flex-col gap-1.5 text-sm">
                {ADMIN_LINKS.map((item) => {
                  const isActive =
                    item.href === "/admin"
                      ? pathname === "/admin"
                      : pathname?.startsWith(item.href);

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      className={`px-3.5 py-2.5 rounded-xl font-medium transition ${
                        isActive
                          ? "bg-blue-600 text-white font-bold"
                          : "text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
                      }`}
                    >
                      {item.label}
                    </Link>
                  );
                })}
              </nav>
            </div>

            <Link
              href="/"
              className="block text-center py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs font-bold"
            >
              بازگشت به سایت ←
            </Link>
          </aside>
        </div>
      )}

      {/* ستون اصلی محتوا */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* نوار بالای پنل مدیریت */}
        <header className="sticky top-0 z-30 h-16 bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 px-4 sm:px-6 flex items-center justify-between gap-4 transition-colors">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="باز کردن منو"
              className="lg:hidden p-2 rounded-xl bg-gray-100 dark:bg-slate-800 text-gray-700 dark:text-slate-200 cursor-pointer"
            >
              ☰
            </button>
            <span className="text-xs sm:text-sm font-bold text-gray-700 dark:text-slate-200">
              خوش آمدید، {session?.user?.name || "مدیر سیستم"}
            </span>
          </div>

          <div className="flex items-center gap-2.5 sm:gap-3">
            <Link
              href="/"
              title="مشاهده فروشگاه"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-xs font-medium text-gray-700 dark:text-slate-200 transition"
            >
              <span>فروشگاه</span>
            </Link>

            {/* دکمه تغییر تم روشن و تاریک */}
            <ThemeToggle />

            {/* آیکون خروج */}
            <button
              type="button"
              onClick={() => signOut({ callbackUrl: "/" })}
              title="خروج از حساب"
              aria-label="خروج از حساب"
              className="w-10 h-10 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/70 text-red-600 dark:text-red-400 flex items-center justify-center transition cursor-pointer"
            >
              <svg
                className="w-5 h-5"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9"
                />
              </svg>
            </button>
          </div>
        </header>

        <main className="flex-1 w-full p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}