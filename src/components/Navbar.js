"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import ThemeToggle from "@/components/ThemeToggle";

export default function Navbar() {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const cartContext = useCart() || {};
  const wishlistContext = useWishlist() || {};

  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  // محاسبه امن تعداد کل کالاهای سبد خرید
  const cartCount =
    typeof cartContext.cartCount === "number"
      ? cartContext.cartCount
      : Array.isArray(cartContext.cart)
      ? cartContext.cart.reduce((sum, item) => sum + (item.quantity || 1), 0)
      : typeof cartContext.totalItems === "number"
      ? cartContext.totalItems
      : 0;

  const wishlistCount = wishlistContext.wishlistCount || 0;

  // بستن منوی کاربر با کلیک بیرون از کادر یا تغییر مسیر صفحه
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isHomeActive = pathname === "/";
  const isProductsActive = pathname?.startsWith("/products");

  return (
    <header
      dir="rtl"
      className="sticky top-0 z-40 w-full bg-white/95 dark:bg-slate-900/95 backdrop-blur-md border-b border-gray-200 dark:border-slate-800 transition-colors duration-300"
    >
      <nav className="w-full px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
        {/* سمت راست: لوگو + لینک‌های صفحه اصلی و محصولات همراه با آیکون */}
        <div className="flex items-center gap-6 sm:gap-8">
          <Link
            href="/"
            className="text-xl sm:text-2xl font-extrabold tracking-tight text-blue-600 dark:text-blue-400 shrink-0"
          >
            KasraShop
          </Link>

          <div className="flex items-center gap-2 sm:gap-3 text-xs sm:text-sm">
            <Link
              href="/"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-medium transition ${
                isHomeActive
                  ? "bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M2.25 12l8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75M8.25 21h8.25"
                />
              </svg>
              <span>صفحه اصلی</span>
            </Link>

            <Link
              href="/products"
              className={`flex items-center gap-1.5 px-3 py-2 rounded-xl font-medium transition ${
                isProductsActive
                  ? "bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 font-bold"
                  : "text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800"
              }`}
            >
              <svg
                className="w-4 h-4 shrink-0"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z"
                />
              </svg>
              <span>محصولات</span>
            </Link>
          </div>
        </div>

        {/* سمت چپ: آیکون سبد خرید + سوییچ کشویی ماه/خورشید + منوی کشویی کاربر + آیکون خروج */}
        <div className="flex items-center gap-2.5 sm:gap-3">
          {/* آیکون سبد خرید */}
          <Link
            href="/cart"
            aria-label="سبد خرید"
            title="سبد خرید"
            className="relative w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-800 dark:text-slate-100 flex items-center justify-center transition"
          >
            <svg
              className="w-5 h-5"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.9}
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
              />
            </svg>
            {cartCount > 0 && (
              <span className="absolute -top-1.5 -start-1.5 min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-[11px] font-extrabold flex items-center justify-center shadow-xs">
                {cartCount.toLocaleString("fa-IR")}
              </span>
            )}
          </Link>

          {/* سوییچ کشویی حالت روشن و تاریک (فقط آیکون ماه و خورشید) */}
          <ThemeToggle />

          {status === "authenticated" && session?.user ? (
            <>
              {/* آیکون حساب کاربری + مثلث بازشوی دسترسی سریع به پنل کاربری */}
              <div className="relative" ref={dropdownRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-expanded={menuOpen}
                  aria-label="منوی حساب کاربری"
                  title="حساب کاربری"
                  className={`h-10 px-2.5 rounded-xl border flex items-center gap-1.5 transition cursor-pointer ${
                    menuOpen
                      ? "bg-blue-50 border-blue-300 text-blue-600 dark:bg-slate-800 dark:border-blue-500 dark:text-blue-400"
                      : "bg-gray-100 hover:bg-gray-200 border-transparent text-gray-800 dark:bg-slate-800 dark:hover:bg-slate-700 dark:text-slate-100"
                  }`}
                >
                  {/* آیکون پروفایل کاربر */}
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
                      d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z"
                    />
                  </svg>

                  {/* مثلث کوچک رو به پایین */}
                  <svg
                    className={`w-2.5 h-2.5 fill-current transition-transform duration-200 ${
                      menuOpen ? "rotate-180" : ""
                    }`}
                    viewBox="0 0 12 12"
                  >
                    <path d="M2 4l4 5 4-5H2z" />
                  </svg>
                </button>

                {/* منوی بازشوی دسترسی سریع */}
                {menuOpen && (
                  <div className="absolute end-0 mt-2.5 w-60 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xl py-2 z-50 text-xs">
                    {/* مشخصات خلاصه کاربر */}
                    <div className="px-4 py-2.5 border-b border-gray-100 dark:border-slate-800">
                      <div className="font-bold text-sm text-gray-800 dark:text-white truncate">
                        {session.user.name}
                      </div>
                      <div className="text-[11px] text-gray-400 dark:text-slate-400 truncate mt-0.5 font-mono">
                        {session.user.email}
                      </div>
                    </div>

                    <div className="py-1.5 space-y-0.5 px-1.5">
                      {session.user.role === "ADMIN" && (
                        <Link
                          href="/admin"
                          className="flex items-center gap-2.5 px-3 py-2 rounded-xl font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition"
                        >
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9.594 3.94c.09-.542.56-.94 1.11-.94h2.593c.55 0 1.02.398 1.11.94l.213 1.281c.063.374.313.686.645.87.074.04.147.083.22.127.324.196.72.257 1.075.124l1.217-.456a1.125 1.125 0 011.37.49l1.296 2.247a1.125 1.125 0 01-.26 1.431l-1.003.827c-.293.24-.438.613-.431.992a6.759 6.759 0 010 .255c-.007.378.138.75.43.99l1.005.828c.424.35.534.954.26 1.43l-1.298 2.247a1.125 1.125 0 01-1.369.491l-1.217-.456c-.355-.133-.75-.072-1.076.124a6.57 6.57 0 01-.22.128c-.331.183-.581.495-.644.869l-.213 1.28c-.09.543-.56.941-1.11.941h-2.594c-.55 0-1.02-.398-1.11-.94l-.213-1.281c-.062-.374-.312-.686-.644-.87a6.52 6.52 0 01-.22-.127c-.325-.196-.72-.257-1.076-.124l-1.217.456a1.125 1.125 0 01-1.369-.49l-1.297-2.247a1.125 1.125 0 01.26-1.431l1.004-.827c.292-.24.437-.613.43-.992a6.932 6.932 0 010-.255c.007-.378-.138-.75-.43-.99l-1.004-.828a1.125 1.125 0 01-.26-1.43l1.297-2.247a1.125 1.125 0 011.37-.491l1.216.456c.356.133.751.072 1.076-.124.072-.044.146-.087.22-.128.332-.183.582-.495.644-.869l.214-1.281z" />
                            <path strokeLinecap="round" strokeLinejoin="round" d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                          </svg>
                          <span>پنل مدیریت فروشگاه</span>
                        </Link>
                      )}

                      <Link
                        href="/dashboard"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                      >
                        <svg className="w-4 h-4 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M17.982 18.725A7.488 7.488 0 0012 15.75a7.488 7.488 0 00-5.982 2.975m11.963 0a9 9 0 10-11.963 0m11.963 0A8.966 8.966 0 0112 21a8.966 8.966 0 01-5.982-2.275M15 9.75a3 3 0 11-6 0 3 3 0 016 0z" />
                        </svg>
                        <span>پیشخوان حساب کاربری</span>
                      </Link>

                      <Link
                        href="/dashboard/orders"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                      >
                        <svg className="w-4 h-4 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007z" />
                        </svg>
                        <span>سفارش‌های من</span>
                      </Link>

                      <Link
                        href="/dashboard/wishlist"
                        className="flex items-center justify-between px-3 py-2 rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                      >
                        <span className="flex items-center gap-2.5">
                          <svg className="w-4 h-4 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z" />
                          </svg>
                          <span>علاقه‌مندی‌های من</span>
                        </span>
                        {wishlistCount > 0 && (
                          <span className="px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 text-[10px] font-bold">
                            {wishlistCount.toLocaleString("fa-IR")}
                          </span>
                        )}
                      </Link>

                      <Link
                        href="/dashboard/addresses"
                        className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-gray-700 dark:text-slate-200 hover:bg-gray-100 dark:hover:bg-slate-800 transition"
                      >
                        <svg className="w-4 h-4 text-purple-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M15 10.5a3 3 0 11-6 0 3 3 0 016 0z" />
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 10.5c0 7.142-7.5 11.25-7.5 11.25S4.5 17.642 4.5 10.5a7.5 7.5 0 1115 0z" />
                        </svg>
                        <span>آدرس‌های من</span>
                      </Link>
                    </div>
                  </div>
                )}
              </div>

              {/* آیکون خروج از حساب کاربری */}
              <button
                type="button"
                onClick={() => signOut({ callbackUrl: "/" })}
                aria-label="خروج از حساب کاربری"
                title="خروج از حساب"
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
            </>
          ) : (
            status !== "loading" && (
              <Link
                href="/login"
                title="ورود / ثبت‌نام"
                className="flex items-center gap-1.5 px-3.5 h-10 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition"
              >
                <svg
                  className="w-4 h-4"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75"
                  />
                </svg>
                <span>ورود</span>
              </Link>
            )
          )}
        </div>
      </nav>
    </header>
  );
}