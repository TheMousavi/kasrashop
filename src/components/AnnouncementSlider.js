"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const SAMPLE_ANNOUNCEMENTS = [
  {
    id: 1,
    badge: "جشنواره فروش ویژه",
    date: "اطلاعیه شماره ۱ • به‌روزرسانی جدید",
    title: "جشنواره تخفیف‌های فصلی KasraShop آغاز شد؛ تا ۴۰٪ تخفیف روی کالاهای منتخب!",
    description:
      "فرصت محدود برای خرید جدیدترین محصولات دیجیتال و لوازم جانبی با قیمت استثنایی و ارسال رایگان به سراسر کشور.",
    buttonText: "مشاهده کالاهای تخفیف‌دار",
    buttonLink: "/products?available=true",
    gradient: "from-blue-600 via-indigo-600 to-violet-700",
    badgeStyle: "bg-amber-400 text-slate-950",
  },
  {
    id: 2,
    badge: "اطلاعیه ارسال سریع",
    date: "اطلاعیه مهم سیستم لجستیک",
    title: "تحویل اکسپرس زیر ۲۴ ساعت برای سفارش‌های ثبت‌شده در شهرهای بزرگ فعال شد",
    description:
      "تمامی سفارش‌هایی که تا ساعت ۱۶ ثبت شوند، در همان روز پردازش و با بسته‌بندی ایمن تحویل ناوگان ارسال سریع می‌گردند.",
    buttonText: "بررسی محصولات آماده ارسال",
    buttonLink: "/products?sort=newest",
    gradient: "from-emerald-600 via-teal-600 to-cyan-700",
    badgeStyle: "bg-white text-emerald-800",
  },
  {
    id: 3,
    badge: "خبر جدید فروشگاه",
    date: "باشگاه مشتریان و کدهای هدیه",
    title: "با ثبت دیدگاه پس از خرید، کد تخفیف اختصاصی برای سفارش بعدی دریافت کنید",
    description:
      "تجربه خرید خود را در صفحه محصولات با سایر کاربران به اشتراک بگذارید و از امتیازهای ویژه کاربران وفادار بهره‌مند شوید.",
    buttonText: "مشاهده پرفروش‌ترین کالاها",
    buttonLink: "/products?sort=bestselling",
    gradient: "from-rose-600 via-pink-600 to-orange-600",
    badgeStyle: "bg-white text-rose-700",
  },
  {
    id: 4,
    badge: "پشتیبانی و مشاوره",
    date: "اطلاعیه خدمات پس از فروش",
    title: "تضمین اصالت کالا و ۷ روز مهلت بررسی و بازگشت بی قید و شرط فعال است",
    description:
      "تیم کارشناسان ما پیش از خرید و پس از تحویل کالا در تمامی روزهای هفته آماده پاسخ‌گویی به سوالات شما هستند.",
    buttonText: "ورود به پنل کاربری",
    buttonLink: "/dashboard",
    gradient: "from-slate-800 via-slate-900 to-blue-950",
    badgeStyle: "bg-blue-400 text-slate-950",
  },
];

export default function AnnouncementSlider() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  useEffect(() => {
    if (isPaused) return;
    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % SAMPLE_ANNOUNCEMENTS.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [isPaused]);

  const handlePrev = () => {
    setCurrentIndex((prev) =>
      prev === 0 ? SAMPLE_ANNOUNCEMENTS.length - 1 : prev - 1
    );
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev + 1) % SAMPLE_ANNOUNCEMENTS.length);
  };

  const activeSlide = SAMPLE_ANNOUNCEMENTS[currentIndex];

  return (
    <section
      dir="rtl"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      className={`relative overflow-hidden rounded-3xl bg-gradient-to-l ${activeSlide.gradient} text-white shadow-md transition-all duration-500`}
    >
      {/* الگوی گرافیکی پس‌زمینه */}
      <div className="pointer-events-none absolute -end-16 -top-16 h-56 w-56 rounded-full bg-white/10 blur-2xl" />
      <div className="pointer-events-none absolute start-1/3 -bottom-20 h-48 w-48 rounded-full bg-black/15 blur-2xl" />

      <div className="relative z-10 p-6 md:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        {/* محتوای خبر / اطلاعیه */}
        <div className="space-y-3 max-w-3xl">
          <div className="flex flex-wrap items-center gap-2.5">
            <span
              className={`px-3 py-1 rounded-full text-[11px] font-extrabold shadow-xs ${activeSlide.badgeStyle}`}
            >
              {activeSlide.badge}
            </span>
            <span className="text-xs text-white/80 font-medium">
              {activeSlide.date}
            </span>
          </div>

          <h2 className="text-lg sm:text-xl md:text-2xl font-extrabold leading-snug">
            {activeSlide.title}
          </h2>

          <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
            {activeSlide.description}
          </p>
        </div>

        {/* دکمه اقدام و کنترل‌های اسلایدر */}
        <div className="flex flex-wrap sm:flex-nowrap items-center justify-between lg:justify-end gap-4 shrink-0">
          <Link
            href={activeSlide.buttonLink}
            className="px-5 py-2.5 rounded-xl bg-white text-slate-900 hover:bg-gray-100 text-xs sm:text-sm font-bold transition shadow-xs"
          >
            {activeSlide.buttonText} ←
          </Link>

          {/* دکمه‌های قبلی و بعدی */}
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
        </div>
      </div>

      {/* نشانگرهای پایین اسلایدر */}
      <div className="relative z-10 px-6 md:px-8 pb-4 flex items-center justify-between">
        <div className="flex items-center gap-2">
          {SAMPLE_ANNOUNCEMENTS.map((slide, idx) => (
            <button
              key={slide.id}
              type="button"
              onClick={() => setCurrentIndex(idx)}
              aria-label={`نمایش اطلاعیه ${idx + 1}`}
              className={`h-2 rounded-full transition-all cursor-pointer ${
                idx === currentIndex
                  ? "w-8 bg-white"
                  : "w-2 bg-white/40 hover:bg-white/70"
              }`}
            />
          ))}
        </div>

        <span className="text-[11px] text-white/75 font-medium">
          اطلاعیه {(currentIndex + 1).toLocaleString("fa-IR")} از{" "}
          {SAMPLE_ANNOUNCEMENTS.length.toLocaleString("fa-IR")}
        </span>
      </div>
    </section>
  );
}