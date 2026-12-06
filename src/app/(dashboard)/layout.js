"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import Navbar from "@/components/Navbar";

const DASHBOARD_MENU = [
  { href: "/dashboard", label: "پیشخوان حساب کاربری", icon: "📊" },
  { href: "/dashboard/profile", label: "اطلاعات هویتی و احراز هویت", icon: "🪪" },
  { href: "/dashboard/wallet", label: "کیف پول و تسویه وجه", icon: "💳" },
  { href: "/dashboard/orders", label: "سفارش‌های من", icon: "📦" },
  { href: "/dashboard/wishlist", label: "علاقه‌مندی‌های من", icon: "❤️" },
  { href: "/dashboard/reviews", label: "دیدگاه‌های من", icon: "💬" },
  { href: "/dashboard/gift-cards", label: "کارت‌های هدیه و تخفیف", icon: "🎁" },
  { href: "/dashboard/recent-views", label: "بازدیدهای اخیر", icon: "👁️" },
  { href: "/dashboard/addresses", label: "آدرس‌های من", icon: "📍" },
];

export default function DashboardLayout({ children }) {
  const pathname = usePathname();
  const { data: session } = useSession();

  return (
    <div className="min-h-screen flex flex-col bg-gray-50 dark:bg-slate-950 transition-colors duration-300">
      {/* هدر اصلی تمام‌عرض سایت */}
      <Navbar />

      {/* محتوای اصلی داشبورد هم‌تراز با لبه‌های هدر */}
      <div dir="rtl" className="flex-1 w-full px-4 sm:px-6 lg:px-8 py-6 text-start">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* پنل منوی سمت راست */}
          <aside className="lg:col-span-3 lg:sticky lg:top-24 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-4 shadow-xs space-y-4 transition-colors">
            {/* مشخصات خلاصه کاربر */}
            <div className="flex items-center gap-3 p-3 rounded-2xl bg-gray-50 dark:bg-slate-800/70">
              <div className="w-11 h-11 rounded-2xl bg-blue-600 text-white font-extrabold text-base flex items-center justify-center shrink-0">
                {session?.user?.name?.charAt(0) || "ک"}
              </div>
              <div className="min-w-0">
                <div className="font-extrabold text-sm text-gray-800 dark:text-white truncate">
                  {session?.user?.name || "کاربر گرامی"}
                </div>
                <div className="text-[11px] text-gray-400 dark:text-slate-400 font-mono truncate mt-0.5">
                  {session?.user?.email || session?.user?.phone || "حساب کاربری"}
                </div>
              </div>
            </div>

            {/* لینک‌های حرکت بین بخش‌های پنل کاربری */}
            <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
              {DASHBOARD_MENU.map((item) => {
                const isActive = pathname === item.href;

                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold whitespace-nowrap transition ${
                      isActive
                        ? "bg-blue-600 text-white shadow-xs"
                        : "text-gray-700 dark:text-slate-300 hover:bg-gray-100 dark:hover:bg-slate-800"
                    }`}
                  >
                    <span className="text-base shrink-0">{item.icon}</span>
                    <span>{item.label}</span>
                  </Link>
                );
              })}

              <div className="hidden lg:block my-1 border-t border-gray-100 dark:border-slate-800" />

              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 whitespace-nowrap transition cursor-pointer"
              >
                <span className="text-base shrink-0">🚪</span>
                <span>خروج از حساب کاربری</span>
              </button>
            </nav>
          </aside>

          {/* ستون محتوای اصلی صفحه انتخاب‌شده */}
          <section className="lg:col-span-9 min-w-0 space-y-6">
            {children}
          </section>
        </div>
      </div>
    </div>
  );
}