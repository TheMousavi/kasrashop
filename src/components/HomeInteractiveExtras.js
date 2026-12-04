"use client";

import { useState } from "react";

const SAMPLE_FAQS = [
  {
    q: "مدت زمان ارسال سفارش‌ها چقدر است؟",
    a: "سفارش‌های ثبت‌شده در روزهای کاری حداکثر ظرف ۲۴ تا ۴۸ ساعت پردازش و از طریق پست پیشتاز یا ارسال اکسپرس به دست شما می‌رسند.",
  },
  {
    q: "چگونه از کدهای تخفیف در سبد خرید استفاده کنم؟",
    a: "پس از افزودن کالاها به سبد خرید و ورود به صفحه سبد خرید، کد تخفیف خود را در کادر مربوطه وارد کرده و روی دکمه «اعمال کد» کلیک کنید تا مبلغ تخفیف به‌صورت آنی کسر شود.",
  },
  {
    q: "آیا امکان پیگیری وضعیت سفارش وجود دارد؟",
    a: "بله، پس از ورود به حساب کاربری در بخش «سفارش‌های من» می‌توانید وضعیت لحظه‌ای سفارش (در انتظار بررسی، در حال پردازش، ارسال‌شده یا تحویل‌شده) را مشاهده کنید.",
  },
  {
    q: "شرایط ثبت دیدگاه و امتیاز برای محصولات چیست؟",
    a: "تمامی کاربران واردشده می‌توانند در صفحه هر محصول دیدگاه و امتیاز ۱ تا ۵ ستاره ثبت کنند. دیدگاه خریداران واقعی کالا با برچسب ویژه «خریدار محصول» نمایش داده می‌شود.",
  },
];

export default function HomeInteractiveExtras() {
  const [openIndex, setOpenIndex] = useState(0);
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setSubscribed(true);
    setEmail("");
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* ستون راست (۷ ستون): سوالات متداول آکاردئونی */}
      <div className="lg:col-span-7 bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-5">
        <div>
          <h2 className="text-lg md:text-xl font-extrabold text-gray-800 dark:text-white">
            سوالات متداول خریداران
          </h2>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            پاسخ سریع به پرتکرارترین پرسش‌ها درباره خرید، ارسال و تخفیف‌ها
          </p>
        </div>

        <div className="space-y-3">
          {SAMPLE_FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div
                key={idx}
                className="rounded-2xl border border-gray-200/80 dark:border-slate-800 overflow-hidden bg-gray-50/60 dark:bg-slate-800/50"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-start font-bold text-xs sm:text-sm text-gray-800 dark:text-slate-100 cursor-pointer"
                >
                  <span>{item.q}</span>
                  <span className="text-blue-600 dark:text-blue-400 text-lg leading-none shrink-0">
                    {isOpen ? "−" : "+"}
                  </span>
                </button>
                {isOpen && (
                  <div className="px-4 pb-4 text-xs text-gray-600 dark:text-slate-300 leading-relaxed border-t border-gray-200/60 dark:border-slate-700/60 pt-3">
                    {item.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* ستون چپ (۵ ستون): عضویت در خبرنامه تخفیف‌ها */}
      <div className="lg:col-span-5 bg-gradient-to-br from-slate-900 via-blue-950 to-indigo-950 text-white p-6 md:p-8 rounded-3xl shadow-md border border-slate-800 space-y-5">
        <span className="inline-block px-3 py-1 rounded-full bg-blue-500/20 border border-blue-400/30 text-blue-200 text-xs font-bold">
          خبرنامه اختصاصی تخفیف‌ها
        </span>

        <h2 className="text-lg md:text-xl font-extrabold leading-snug">
          اولین نفر از کدهای تخفیف و جشنواره‌ها باخبر شوید!
        </h2>

        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
          با عضویت در خبرنامه فروشگاه، کدهای تخفیف دوره‌ای و اطلاعیه موجود شدن کالاهای ویژه مستقیم برای شما ارسال می‌شود.
        </p>

        {subscribed ? (
          <div className="p-4 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 text-emerald-200 text-xs font-medium leading-relaxed">
            ✓ ایمیل شما با موفقیت در خبرنامه ثبت شد. کد تخفیف خوش‌آمدگویی برای جشنواره‌های پیش‌رو فعال خواهد شد.
          </div>
        ) : (
          <form onSubmit={handleSubscribe} className="space-y-3">
            <input
              type="email"
              required
              dir="ltr"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full px-4 py-3 rounded-xl bg-white/10 border border-white/20 text-white placeholder-slate-400 text-xs sm:text-sm text-left focus:outline-none focus:ring-2 focus:ring-blue-400"
            />
            <button
              type="submit"
              className="w-full py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs sm:text-sm transition cursor-pointer shadow-sm"
            >
              عضویت رایگان در خبرنامه
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-white/10 flex items-center justify-between text-[11px] text-slate-400">
          <span>بدون ارسال پیام‌های مزاحم</span>
          <span>لغو عضویت در هر زمان</span>
        </div>
      </div>
    </div>
  );
}

