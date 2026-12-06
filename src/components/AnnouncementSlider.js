"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const THEME_STYLES = {
  blue: {
    gradient: "from-blue-600 via-indigo-600 to-violet-700",
    badgeStyle: "bg-amber-400 text-slate-950",
  },
  emerald: {
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    badgeStyle: "bg-white text-emerald-800",
  },
  rose: {
    gradient: "from-rose-600 via-pink-600 to-orange-600",
    badgeStyle: "bg-white text-rose-700",
  },
  slate: {
    gradient: "from-slate-800 via-slate-900 to-blue-950",
    badgeStyle: "bg-blue-400 text-slate-950",
  },
  amber: {
    gradient: "from-amber-600 via-orange-600 to-red-600",
    badgeStyle: "bg-slate-950 text-amber-300",
  },
};

const FALLBACK_ANNOUNCEMENTS = [
  {
    _id: "sample-1",
    badge: "جشنواره فروش ویژه",
    date: "اطلاعیه شماره ۱ • به‌روزرسانی جدید",
    title:
      "جشنواره تخفیف‌های فصلی KasraShop آغاز شد؛ تا ۴۰٪ تخفیف روی کالاهای منتخب!",
    description:
      "فرصت محدود برای خرید جدیدترین محصولات دیجیتال و لوازم جانبی با قیمت استثنایی و ارسال رایگان به سراسر کشور.",
    buttonText: "مشاهده کالاهای تخفیف‌دار",
    buttonLink: "/products?available=true",
    theme: "blue",
  },
  {
    _id: "sample-2",
    badge: "اطلاعیه ارسال سریع",
    date: "اطلاعیه مهم سیستم لجستیک",
    title:
      "تحویل اکسپرس زیر ۲۴ ساعت برای سفارش‌های ثبت‌شده در شهرهای بزرگ فعال شد",
    description:
      "تمامی سفارش‌هایی که تا ساعت ۱۶ ثبت شوند، در همان روز پردازش و با بسته‌بندی ایمن تحویل ناوگان ارسال سریع می‌گردند.",
    buttonText: "بررسی محصولات آماده ارسال",
    buttonLink: "/products?sort=newest",
    theme: "emerald",
  },
];

export default function AnnouncementSlider({ slides }) {
  const items = Array.isArray(slides) ? slides : FALLBACK_ANNOUNCEMENTS;

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    setCurrentIndex(0);
  }, [items.length]);

  useEffect(() => {
    if (isPaused || items.length <= 1) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % items.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused, items.length]);

  if (items.length === 0) {
    return null;
  }

  const safeIndex = currentIndex >= items.length ? 0 : currentIndex;
  const activeSlide = items[safeIndex];
  const themeStyle = THEME_STYLES[activeSlide.theme] || THEME_STYLES.blue;

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? items.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % items.length);
  };

  return (
    <section
      dir="rtl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-l ${themeStyle.gradient} text-white shadow-md transition-all duration-500`}
    >
      <div className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute start-1/3 -bottom-20 h-48 w-48 rounded-full bg-black/15 blur-2xl" />

      <div className="relative z-10 p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            {activeSlide.badge && (
              <span
                className={`px-3 py-1 rounded-full text-[11px] font-extrabold shadow-xs ${themeStyle.badgeStyle}`}
              >
                {activeSlide.badge}
              </span>
            )}
            {activeSlide.date && (
              <span className="text-xs text-white/80 font-medium">
                {activeSlide.date}
              </span>
            )}
          </div>

          <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold leading-snug">
            {activeSlide.title}
          </h2>

          {activeSlide.description && (
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              {activeSlide.description}
            </p>
          )}
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 shrink-0">
          {activeSlide.buttonText && (
            <Link
              href={activeSlide.buttonLink || "/products"}
              className="px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-gray-100 text-xs sm:text-sm font-bold transition shadow-xs"
            >
              {activeSlide.buttonText} ←
            </Link>
          )}

          {items.length > 1 && (
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handlePrev}
                aria-label="اطلاعیه قبلی"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-sm font-bold transition cursor-pointer"
              >
                →
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="اطلاعیه بعدی"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 flex items-center justify-center text-sm font-bold transition cursor-pointer"
              >
                ←
              </button>
            </div>
          )}
        </div>
      </div>

      {items.length > 1 && (
        <div className="relative z-10 px-6 md:px-8 pb-4 flex items-center justify-between">
          <div className="flex items-center gap-2">
            {items.map((slide, idx) => (
              <button
                key={slide._id || idx}
                type="button"
                onClick={() => setCurrentIndex(idx)}
                aria-label={`نمایش اطلاعیه ${idx + 1}`}
                className={`h-2 rounded-full transition-all cursor-pointer ${
                  idx === safeIndex
                    ? "w-8 bg-white"
                    : "w-2 bg-white/40 hover:bg-white/70"
                }`}
              />
            ))}
          </div>

          <span className="text-[11px] text-white/75 font-medium">
            اطلاعیه {(safeIndex + 1).toLocaleString("fa-IR")} از{" "}
            {items.length.toLocaleString("fa-IR")}
          </span>
        </div>
      )}
    </section>
  );
}