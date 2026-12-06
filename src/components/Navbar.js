"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter, usePathname } from "next/navigation";
import { useSession, signOut } from "next-auth/react";
import { useCart } from "@/context/CartContext";
import { useWishlist } from "@/context/WishlistContext";
import ThemeToggle from "@/components/ThemeToggle";

const FALLBACK_NOTIFICATIONS = [
  {
    id: "n-1",
    type: "FESTIVAL",
    badge: "جشنواره ویژه",
    title: "تخفیف‌های فصلی روی کالاهای منتخب آغاز شد!",
    description: "تا ۴۰٪ تخفیف ویژه برای خریدهای آنلاین به همراه ارسال رایگان.",
    link: "/products?available=true",
    date: "امروز",
  },
  {
    id: "n-2",
    type: "DISCOUNT",
    badge: "کد تخفیف",
    title: "کد تخفیف خوش‌آمدگویی ویژه اعضای جدید",
    description: "با ثبت‌نام در سایت از کدهای تخفیف دوره‌ای بهره‌مند شوید.",
    link: "/products",
    date: "فعال",
  },
  {
    id: "n-3",
    type: "NEWS",
    badge: "اطلاعیه ارسال",
    title: "ارسال سریع سفارش‌ها به سراسر کشور",
    description: "پردازش و تحویل سفارش‌های ثبت‌شده در کوتاه‌ترین زمان ممکن.",
    link: "/contact",
    date: "اطلاعیه سیستم",
  },
];

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const { data: session, status } = useSession();
  const cartContext = useCart() || {};
  const wishlistContext = useWishlist() || {};

  const cartCount =
    status === "authenticated" ? cartContext.cartCount || 0 : 0;
  const wishlistCount =
    status === "authenticated" ? wishlistContext.wishlistCount || 0 : 0;

  const [searchQuery, setSearchQuery] = useState("");
  const [searchFocused, setSearchFocused] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [catDropdownOpen, setCatDropdownOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

  const [categories, setCategories] = useState([]);
  const [notifications, setNotifications] = useState(FALLBACK_NOTIFICATIONS);
  const [copiedCode, setCopiedCode] = useState("");

  const [siteSettings, setSiteSettings] = useState({
    siteName: "KasraShop",
    announcementText: "",
    isAnnouncementActive: false,
  });

  const userMenuRef = useRef(null);
  const catMenuRef = useRef(null);
  const notifMenuRef = useRef(null);
  const searchInputRef = useRef(null);

  // دریافت تنظیمات، دسته‌بندی‌ها، اطلاعیه‌ها، اعلان موجودی و تخفیف‌های فعال
// ۱. دریافت تنظیمات، دسته‌بندی‌ها، اطلاعیه‌ها و تخفیف‌های فعال (فقط یک‌بار)
  useEffect(() => {
    Promise.all([
      fetch("/api/settings").then(parseSafeJson).catch(() => ({})),
      fetch("/api/categories").then(parseSafeJson).catch(() => ({})),
      fetch("/api/settings/slides").then(parseSafeJson).catch(() => ({})),
      fetch("/api/coupons").then(parseSafeJson).catch(() => ({})),
    ]).then(([settingsData, catData, slidesData, couponsData]) => {
      const s = settingsData.setting || settingsData.settings || settingsData;
      if (s && typeof s === "object") {
        setSiteSettings({
          siteName: s.siteName || "KasraShop",
          announcementText: s.announcementText || "",
          isAnnouncementActive: Boolean(s.isAnnouncementActive),
        });
      }

      const rawCats = Array.isArray(catData.categories)
        ? catData.categories
        : Array.isArray(catData)
        ? catData
        : [];
      setCategories(rawCats.filter((c) => c.isActive !== false));

      const dynamicItems = [];

      if (s?.isAnnouncementActive && s?.announcementText) {
        dynamicItems.push({
          id: "top-announcement",
          type: "NEWS",
          badge: "اطلاعیه مهم",
          title: s.announcementText,
          description: "اطلاعیه ویژه مدیریت فروشگاه",
          link: "/products",
          date: "جدید",
        });
      }

      const slides = Array.isArray(slidesData.slides) ? slidesData.slides : [];
      slides
        .filter((sl) => sl.isActive !== false)
        .forEach((sl, idx) => {
          dynamicItems.push({
            id: sl._id || `slide-${idx}`,
            type: "FESTIVAL",
            badge: sl.badge || "جشنواره",
            title: sl.title,
            description: sl.description || "",
            link: sl.buttonLink || "/products",
            date: sl.date || "فعال",
          });
        });

      const coupons = Array.isArray(couponsData.coupons)
        ? couponsData.coupons
        : Array.isArray(couponsData)
        ? couponsData
        : [];
      coupons
        .filter((c) => c.isActive !== false)
        .slice(0, 3)
        .forEach((c) => {
          const amountText =
            c.discountType === "PERCENTAGE"
              ? `${(c.discountValue || 0).toLocaleString("fa-IR")}٪ تخفیف`
              : `${(c.discountValue || 0).toLocaleString("fa-IR")} تومان تخفیف`;
          dynamicItems.push({
            id: c._id || c.code,
            type: "DISCOUNT",
            badge: "کد تخفیف",
            code: c.code,
            title: `${amountText} با کد ${c.code}`,
            description:
              c.minOrderAmount > 0
                ? `قابل استفاده برای سفارش‌های بالای ${c.minOrderAmount.toLocaleString("fa-IR")} تومان`
                : "قابل اعمال روی تمام سبدهای خرید",
            link: "/products",
            date: "تخفیف فعال",
          });
        });

      if (dynamicItems.length > 0) {
        setNotifications((prev) => {
          const restockItems = prev.filter((item) =>
            String(item.id).startsWith("restock-")
          );
          return [...restockItems, ...dynamicItems];
        });
      }
    });
  }, []);

  // ۲. دریافت اعلان‌های «موجود شد!» پس از احراز هویت کاربر
  useEffect(() => {
    if (status !== "authenticated") return;

    fetch("/api/products/stock-alert", { cache: "no-store" })
      .then(parseSafeJson)
      .then((stockAlertData) => {
        const restocked = Array.isArray(stockAlertData?.restockedAlerts)
          ? stockAlertData.restockedAlerts
          : [];
        if (restocked.length === 0) return;

        const restockNotifications = restocked.map((item) => ({
          id: `restock-${item.alertId}`,
          type: "DISCOUNT",
          badge: "موجود شد! 🔔",
          title: `کالای «${item.title}» دوباره موجود شد!`,
          description: "این کالا طبق درخواست شما مجدداً در انبار فروشگاه شارژ شد.",
          link: `/products/${item.slug}`,
          date: "هم‌اکنون",
        }));

        setNotifications((prev) => {
          const otherItems = prev.filter(
            (item) => !String(item.id).startsWith("restock-")
          );
          return [...restockNotifications, ...otherItems];
        });
      })
      .catch(() => {});
  }, [status]);

  // بستن منوها هنگام تغییر مسیر
  useEffect(() => {
    setMobileMenuOpen(false);
    setUserMenuOpen(false);
    setCatDropdownOpen(false);
    setNotifOpen(false);
  }, [pathname]);

  // بستن منوها با کلیک خارج از کادر
  useEffect(() => {
    const handleClickOutside = (e) => {
      if (userMenuRef.current && !userMenuRef.current.contains(e.target)) {
        setUserMenuOpen(false);
      }
      if (catMenuRef.current && !catMenuRef.current.contains(e.target)) {
        setCatDropdownOpen(false);
      }
      if (notifMenuRef.current && !notifMenuRef.current.contains(e.target)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) {
      router.push("/products");
      return;
    }
    router.push(`/products?search=${encodeURIComponent(trimmed)}`);
  };

  const handleCopyCoupon = (e, code) => {
    e.preventDefault();
    e.stopPropagation();
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(""), 2000);
  };

  const handleLogout = async () => {
    if (typeof cartContext.clearCart === "function") {
      cartContext.clearCart();
    }
    await signOut({ callbackUrl: "/" });
  };

  const isAdmin = session?.user?.role === "ADMIN";
  const isSearchExpanded = searchFocused || searchQuery.trim().length > 0;

  return (
    <header dir="rtl" className="sticky top-0 z-40 w-full text-start">
      {/* نوار اطلاع‌رسانی بالای هدر */}
      {siteSettings.isAnnouncementActive && siteSettings.announcementText && (
        <div className="w-full bg-gradient-to-l from-blue-600 via-indigo-600 to-violet-700 text-white text-[11px] sm:text-xs font-medium py-2 px-4 sm:px-6 lg:px-8 text-center">
          {siteSettings.announcementText}
        </div>
      )}

      {/* نوار اصلی تمام‌عرض هدر */}
      <div className="w-full bg-white/95 dark:bg-slate-950/95 backdrop-blur-md border-b border-gray-200/80 dark:border-slate-800 transition-colors duration-300">
        <div className="w-full px-4 sm:px-6 lg:px-8 h-16 sm:h-20 flex items-center justify-between gap-3">
          {/* ==================== سمت راست هدر ==================== */}
          <div className="flex items-center gap-3 lg:gap-5 shrink-0">
            {/* دکمه منوی موبایل */}
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="منوی اصلی"
              className="lg:hidden w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-800 text-gray-700 dark:text-slate-200 flex items-center justify-center transition cursor-pointer"
            >
              {mobileMenuOpen ? (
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
                    d="M6 18L18 6M6 6l12 12"
                  />
                </svg>
              ) : (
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
                    d="M4 6h16M4 12h16M4 18h16"
                  />
                </svg>
              )}
            </button>

            {/* لوگو */}
            <Link
              href="/"
              className="text-xl sm:text-2xl font-black tracking-tight text-blue-600 dark:text-blue-400"
            >
              {siteSettings.siteName}
            </Link>

            {/* منوی ناوبری دسکتاپ همراه با آیکون */}
            <nav className="hidden lg:flex items-center gap-1 xl:gap-2 text-xs xl:text-sm font-bold text-gray-600 dark:text-slate-300">
              {/* صفحه اصلی */}
              <Link
                href="/"
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl transition ${
                  pathname === "/"
                    ? "bg-blue-50/80 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400"
                    : "hover:bg-gray-100/80 dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400"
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

              {/* دسته‌بندی‌ها */}
              <div
                ref={catMenuRef}
                className="relative"
                onMouseEnter={() => setCatDropdownOpen(true)}
                onMouseLeave={() => setCatDropdownOpen(false)}
              >
                <button
                  type="button"
                  onClick={() => setCatDropdownOpen((prev) => !prev)}
                  className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl transition cursor-pointer ${
                    catDropdownOpen
                      ? "bg-blue-50/80 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400"
                      : "hover:bg-gray-100/80 dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400"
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
                  <span>دسته‌بندی‌ها</span>
                  <svg
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      catDropdownOpen ? "rotate-180 text-blue-600" : ""
                    }`}
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M19 9l-7 7-7-7"
                    />
                  </svg>
                </button>

                {catDropdownOpen && (
                  <div className="absolute right-0 top-full pt-1.5 w-64 z-50">
                    <div className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xl p-2 space-y-1">
                      <div className="px-3 py-1.5 text-[11px] font-medium text-gray-400 dark:text-slate-500 border-b border-gray-100 dark:border-slate-800">
                        دسته‌بندی محصولات فروشگاه
                      </div>

                      {categories.length === 0 ? (
                        <div className="px-3 py-3 text-xs text-gray-500 dark:text-slate-400">
                          در حال بارگذاری دسته‌بندی‌ها...
                        </div>
                      ) : (
                        <div className="max-h-72 overflow-y-auto divide-y divide-gray-50 dark:divide-slate-800/60">
                          {categories.map((cat) => (
                            <Link
                              key={cat._id}
                              href={`/products?category=${encodeURIComponent(
                                cat.slug || cat._id
                              )}`}
                              className="flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-bold text-gray-700 dark:text-slate-200 hover:bg-blue-50 dark:hover:bg-slate-800 hover:text-blue-600 dark:hover:text-blue-400 transition"
                            >
                              <div className="flex items-center gap-2.5">
                                <span className="w-6 h-6 rounded-lg bg-blue-50 dark:bg-blue-950/70 text-blue-600 dark:text-blue-400 text-[11px] font-extrabold flex items-center justify-center overflow-hidden shrink-0">
                                  {cat.image ? (
                                    <img
                                      src={cat.image}
                                      alt={cat.name}
                                      className="w-full h-full object-cover"
                                    />
                                  ) : (
                                    cat.name?.charAt(0)
                                  )}
                                </span>
                                <span>{cat.name}</span>
                              </div>
                              <span className="text-gray-400 text-[11px]">←</span>
                            </Link>
                          ))}
                        </div>
                      )}

                      <div className="pt-1 border-t border-gray-100 dark:border-slate-800">
                        <Link
                          href="/products"
                          className="block text-center py-2 rounded-xl bg-gray-50 dark:bg-slate-800/80 text-blue-600 dark:text-blue-400 text-xs font-extrabold hover:bg-blue-50 dark:hover:bg-slate-800 transition"
                        >
                          مشاهده همه کالاها
                        </Link>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* محصولات */}
              <Link
                href="/products"
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl transition ${
                  pathname?.startsWith("/products")
                    ? "bg-blue-50/80 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400"
                    : "hover:bg-gray-100/80 dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400"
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
                    d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                  />
                </svg>
                <span>محصولات</span>
              </Link>

              {/* ارتباط با ما */}
              <Link
                href="/contact"
                className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl transition ${
                  pathname === "/contact"
                    ? "bg-blue-50/80 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400"
                    : "hover:bg-gray-100/80 dark:hover:bg-slate-900 hover:text-blue-600 dark:hover:text-blue-400"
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
                    d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                  />
                </svg>
                <span>ارتباط با ما</span>
              </Link>
            </nav>
          </div>

          {/* ==================== سمت چپ هدر ==================== */}
          <div className="flex items-center gap-2 sm:gap-2.5 flex-1 justify-end">
            {/* باکس جستجوی هوشمند (در حالت عادی کوچک و هنگام کلیک بزرگ‌تر می‌شود) */}
            <form
              onSubmit={handleSearch}
              className={`hidden md:block transition-all duration-300 ease-out ${
                isSearchExpanded
                  ? "w-64 lg:w-72 xl:w-80"
                  : "w-40 lg:w-44 xl:w-48"
              }`}
            >
              <div className="relative w-full">
                <input
                  ref={searchInputRef}
                  type="text"
                  value={searchQuery}
                  onFocus={() => setSearchFocused(true)}
                  onBlur={() => setSearchFocused(false)}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={
                    isSearchExpanded
                      ? "نام کالا، برند یا دسته‌بندی را بنویسید..."
                      : "جستجو..."
                  }
                  className={`w-full pr-3.5 py-2 rounded-xl border text-xs transition-all duration-300 focus:outline-none ${
                    searchQuery ? "pl-14" : "pl-9"
                  } ${
                    isSearchExpanded
                      ? "bg-white dark:bg-slate-900 border-blue-500 ring-2 ring-blue-500/20 text-gray-900 dark:text-white shadow-sm"
                      : "bg-gray-100/85 dark:bg-slate-900 border-gray-200/80 dark:border-slate-800 text-gray-800 dark:text-white placeholder:text-gray-400 dark:placeholder:text-slate-500 hover:border-gray-300 dark:hover:border-slate-700"
                  }`}
                />

                {searchQuery && (
                  <button
                    type="button"
                    onMouseDown={(e) => {
                      e.preventDefault();
                      setSearchQuery("");
                      searchInputRef.current?.focus();
                    }}
                    aria-label="پاک کردن جستجو"
                    className="absolute inset-y-0 left-8 px-1.5 flex items-center text-[11px] text-gray-400 hover:text-rose-500 cursor-pointer"
                  >
                    ✕
                  </button>
                )}

                <button
                  type="submit"
                  aria-label="جستجو"
                  className={`absolute inset-y-0 left-0 px-3 flex items-center transition cursor-pointer ${
                    isSearchExpanded
                      ? "text-blue-600 dark:text-blue-400"
                      : "text-gray-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400"
                  }`}
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </button>
              </div>
            </form>

            {/* زنگوله پیام‌ها، اطلاعیه‌ها، تخفیف‌ها و جشنواره‌ها */}
            <div
              ref={notifMenuRef}
              className="relative py-1 shrink-0"
              onMouseEnter={() => setNotifOpen(true)}
              onMouseLeave={() => setNotifOpen(false)}
            >
              <button
                type="button"
                onClick={() => setNotifOpen((prev) => !prev)}
                aria-label="اطلاعیه‌ها، تخفیف‌ها و جشنواره‌ها"
                className="relative w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-gray-200/80 dark:border-slate-800 text-gray-700 dark:text-slate-200 flex items-center justify-center transition cursor-pointer"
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
                    d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0"
                  />
                </svg>

                {notifications.length > 0 && (
                  <span className="absolute -bottom-1 -right-1 min-w-5 h-5 px-1 rounded-md bg-rose-500 text-white text-[11px] font-extrabold flex items-center justify-center shadow-xs">
                    {notifications.length.toLocaleString("fa-IR")}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute left-0 top-full pt-1.5 w-80 sm:w-96 z-50">
                  <div className="rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-2xl overflow-hidden">
                    <div className="px-4 py-3 bg-gray-50/90 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                        <span className="font-extrabold text-xs text-gray-800 dark:text-white">
                          اطلاعیه‌ها، جشنواره‌ها و تخفیف‌ها
                        </span>
                      </div>
                      <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300">
                        {notifications.length.toLocaleString("fa-IR")} پیام
                      </span>
                    </div>

                    <div className="max-h-80 overflow-y-auto divide-y divide-gray-100 dark:divide-slate-800">
                      {notifications.map((item) => {
                        const badgeColor =
                          item.type === "DISCOUNT"
                            ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                            : item.type === "FESTIVAL"
                            ? "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                            : "bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-300";

                        return (
                          <Link
                            key={item.id}
                            href={item.link || "/products"}
                            className="block p-3.5 hover:bg-gray-50 dark:hover:bg-slate-800/60 transition space-y-1.5"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span
                                className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${badgeColor}`}
                              >
                                {item.badge}
                              </span>
                              <span className="text-[10px] text-gray-400 dark:text-slate-500">
                                {item.date}
                              </span>
                            </div>

                            <div className="font-bold text-xs text-gray-800 dark:text-white leading-snug">
                              {item.title}
                            </div>

                            {item.description && (
                              <p className="text-[11px] text-gray-500 dark:text-slate-400 leading-relaxed line-clamp-2">
                                {item.description}
                              </p>
                            )}

                            {item.code && (
                              <div className="pt-1 flex items-center justify-between">
                                <span className="font-mono text-[11px] font-bold px-2 py-0.5 rounded bg-gray-100 dark:bg-slate-800 text-blue-600 dark:text-blue-400">
                                  {item.code}
                                </span>
                                <button
                                  type="button"
                                  onClick={(e) => handleCopyCoupon(e, item.code)}
                                  className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400 hover:underline cursor-pointer"
                                >
                                  {copiedCode === item.code
                                    ? "کپی شد ✓"
                                    : "کپی کد تخفیف"}
                                </button>
                              </div>
                            )}
                          </Link>
                        );
                      })}
                    </div>

                    <div className="p-2.5 bg-gray-50/80 dark:bg-slate-800/60 border-t border-gray-100 dark:border-slate-800 text-center">
                      <Link
                        href="/products?discount=true"
                        className="text-xs font-extrabold text-blue-600 dark:text-blue-400 hover:underline"
                      >
                        مشاهده کالاهای تخفیف‌دار فروشگاه ←
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* دکمه تغییر تم روشن و تاریک */}
            <ThemeToggle />

            {/* وضعیت ورود کاربر */}
            {status === "loading" ? (
              <div className="w-24 h-10 rounded-xl bg-gray-100 dark:bg-slate-800 animate-pulse shrink-0" />
            ) : status === "authenticated" ? (
              <>
                {/* علاقه‌مندی‌ها */}
                <Link
                  href="/dashboard/wishlist"
                  aria-label="علاقه‌مندی‌ها"
                  title="علاقه‌مندی‌های من"
                  className="relative w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-gray-200/80 dark:border-slate-800 text-gray-700 dark:text-slate-200 flex items-center justify-center transition shrink-0"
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
                      d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
                    />
                  </svg>
                  {wishlistCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-rose-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                      {wishlistCount.toLocaleString("fa-IR")}
                    </span>
                  )}
                </Link>

                {/* سبد خرید */}
                <Link
                  href="/cart"
                  aria-label="سبد خرید"
                  title="سبد خرید"
                  className="relative w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-900 dark:hover:bg-slate-800 border border-gray-200/80 dark:border-slate-800 text-gray-700 dark:text-slate-200 flex items-center justify-center transition shrink-0"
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
                      d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
                    />
                  </svg>
                  {cartCount > 0 && (
                    <span className="absolute -top-1.5 -right-1.5 min-w-5 h-5 px-1 rounded-full bg-blue-600 text-white text-[10px] font-extrabold flex items-center justify-center">
                      {cartCount.toLocaleString("fa-IR")}
                    </span>
                  )}
                </Link>

                {/* منوی کاربری */}
                <div className="relative shrink-0" ref={userMenuRef}>
                  <button
                    type="button"
                    onClick={() => setUserMenuOpen((prev) => !prev)}
                    className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white hover:bg-gray-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-100 text-xs sm:text-sm font-bold transition cursor-pointer"
                  >
                    <span className="w-6 h-6 rounded-lg bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center">
                      {session?.user?.name?.charAt(0) || "ک"}
                    </span>
                    <span className="hidden xl:inline max-w-24 truncate">
                      {session?.user?.name || "حساب کاربری"}
                    </span>
                  </button>

                  {userMenuOpen && (
                    <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-xl py-2 z-50 text-xs">
                      <div className="px-4 py-2.5 border-b border-gray-100 dark:border-slate-800">
                        <div className="font-bold text-gray-800 dark:text-white truncate">
                          {session?.user?.name}
                        </div>
                        <div className="text-[11px] text-gray-400 dark:text-slate-400 font-mono truncate mt-0.5">
                          {session?.user?.email}
                        </div>
                      </div>

                      <div className="py-1.5 space-y-0.5">
                        {isAdmin && (
                          <Link
                            href="/admin"
                            className="block px-4 py-2 font-bold text-amber-600 dark:text-amber-400 hover:bg-amber-50/70 dark:hover:bg-amber-950/40 transition"
                          >
                            پنل مدیریت فروشگاه
                          </Link>
                        )}
                        <Link
                          href="/dashboard"
                          className="block px-4 py-2 font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
                        >
                          پیشخوان حساب کاربری
                        </Link>
                        <Link
                          href="/dashboard/wallet"
                          className="block px-4 py-2 font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
                        >
                          کیف پول و تسویه وجه
                        </Link>
                        <Link
                          href="/dashboard/orders"
                          className="block px-4 py-2 font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
                        >
                          سفارش‌های من
                        </Link>
                        <Link
                          href="/dashboard/wishlist"
                          className="block px-4 py-2 font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
                        >
                          علاقه‌مندی‌های من
                        </Link>
                        <Link
                          href="/dashboard/addresses"
                          className="block px-4 py-2 font-medium text-gray-700 dark:text-slate-200 hover:bg-gray-50 dark:hover:bg-slate-800 transition"
                        >
                          آدرس‌های من
                        </Link>
                      </div>

                      <div className="pt-1.5 border-t border-gray-100 dark:border-slate-800">
                        <button
                          type="button"
                          onClick={handleLogout}
                          className="w-full text-start px-4 py-2 font-bold text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer"
                        >
                          خروج از حساب کاربری
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              /* دکمه یکپارچه «ورود | ثبت‌نام» */
              <div className="inline-flex items-center gap-2 px-3 py-2 rounded-xl bg-white hover:bg-gray-50 dark:bg-slate-900 dark:hover:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-slate-100 text-xs sm:text-sm font-bold shadow-2xs transition-all duration-200 select-none shrink-0">
                <Link
                  href="/login"
                  aria-label="ورود به حساب کاربری"
                  className="flex items-center text-gray-700 dark:text-slate-200 hover:text-blue-600 dark:hover:text-blue-400 transition"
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
                      d="M13 4H8a3 3 0 00-3 3v10a3 3 0 003 3h5M20 12H10m0 0l3.5-3.5M10 12l3.5 3.5"
                    />
                  </svg>
                </Link>

                <div className="flex items-center gap-1.5">
                  <Link
                    href="/login"
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition"
                  >
                    ورود
                  </Link>
                  <span className="text-gray-300 dark:text-slate-600 font-light">
                    |
                  </span>
                  <Link
                    href="/register"
                    className="hover:text-blue-600 dark:hover:text-blue-400 transition"
                  >
                    ثبت‌نام
                  </Link>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* ==================== منوی بازشونده موبایل ==================== */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-gray-100 dark:border-slate-800 bg-white dark:bg-slate-950 px-4 sm:px-6 py-4 space-y-4">
            <form onSubmit={handleSearch} className="md:hidden">
              <div className="relative w-full">
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="جستجو در محصولات..."
                  className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-800 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  aria-label="جستجو"
                  className="absolute inset-y-0 left-0 px-3 flex items-center text-gray-500 dark:text-slate-400"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={2.2}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21 21l-4.35-4.35m1.85-5.15a7 7 0 11-14 0 7 7 0 0114 0z"
                    />
                  </svg>
                </button>
              </div>
            </form>

            <nav className="flex flex-col gap-1 text-xs sm:text-sm font-bold text-gray-700 dark:text-slate-200">
              <Link
                href="/"
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-900 transition"
              >
                <svg
                  className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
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

              {categories.length > 0 && (
                <div className="px-3 py-2 space-y-2">
                  <div className="flex items-center gap-2 text-[11px] font-bold text-gray-500 dark:text-slate-400">
                    <svg
                      className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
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
                    <span>دسته‌بندی محصولات</span>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {categories.map((cat) => (
                      <Link
                        key={cat._id}
                        href={`/products?category=${encodeURIComponent(
                          cat.slug || cat._id
                        )}`}
                        className="px-3 py-1.5 rounded-lg bg-gray-100 dark:bg-slate-900 text-xs font-bold text-gray-700 dark:text-slate-200"
                      >
                        {cat.name}
                      </Link>
                    ))}
                  </div>
                </div>
              )}

              <Link
                href="/products"
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-900 transition"
              >
                <svg
                  className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15.75 10.5V6a3.75 3.75 0 10-7.5 0v4.5m11.356-1.993l1.263 12c.07.665-.45 1.243-1.119 1.243H4.25a1.125 1.125 0 01-1.12-1.243l1.264-12A1.125 1.125 0 015.513 7.5h12.974c.576 0 1.059.435 1.119 1.007zM8.625 10.5a.375.375 0 11-.75 0 .375.375 0 01.75 0zm7.5 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z"
                  />
                </svg>
                <span>محصولات فروشگاه</span>
              </Link>

              <Link
                href="/contact"
                className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-900 transition"
              >
                <svg
                  className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M2.25 6.75c0 8.284 6.716 15 15 15h2.25a2.25 2.25 0 002.25-2.25v-1.372c0-.516-.351-.966-.852-1.091l-4.423-1.106c-.44-.11-.902.055-1.173.417l-.97 1.293c-.282.376-.769.542-1.21.38a12.035 12.035 0 01-7.143-7.143c-.162-.441.004-.928.38-1.21l1.293-.97c.363-.271.527-.734.417-1.173L6.963 3.102a1.125 1.125 0 00-1.091-.852H4.5A2.25 2.25 0 002.25 4.5v2.25z"
                  />
                </svg>
                <span>ارتباط با ما</span>
              </Link>

              {status === "authenticated" ? (
                <>
                  <div className="my-1 border-t border-gray-100 dark:border-slate-800" />
                  {isAdmin && (
                    <Link
                      href="/admin"
                      className="px-3 py-2.5 rounded-xl text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/40 transition"
                    >
                      پنل مدیریت فروشگاه
                    </Link>
                  )}
                  <Link
                    href="/dashboard"
                    className="px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-900 transition"
                  >
                    پیشخوان حساب کاربری
                  </Link>
                  <Link
                    href="/dashboard/wallet"
                    className="px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-900 transition"
                  >
                    کیف پول و تسویه وجه
                  </Link>
                  <Link
                    href="/cart"
                    className="px-3 py-2.5 rounded-xl hover:bg-gray-100 dark:hover:bg-slate-900 transition"
                  >
                    سبد خرید ({cartCount.toLocaleString("fa-IR")})
                  </Link>
                  <button
                    type="button"
                    onClick={handleLogout}
                    className="text-start px-3 py-2.5 rounded-xl text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/40 transition cursor-pointer"
                  >
                    خروج از حساب کاربری
                  </button>
                </>
              ) : (
                <>
                  <div className="my-1 border-t border-gray-100 dark:border-slate-800" />
                  <div className="grid grid-cols-2 gap-2 pt-1">
                    <Link
                      href="/login"
                      className="py-2.5 text-center rounded-xl bg-blue-600 text-white font-bold"
                    >
                      ورود به حساب
                    </Link>
                    <Link
                      href="/register"
                      className="py-2.5 text-center rounded-xl bg-gray-100 dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-gray-800 dark:text-slate-100 font-bold"
                    >
                      ثبت‌نام
                    </Link>
                  </div>
                </>
              )}
            </nav>
          </div>
        )}
      </div>
    </header>
  );
}