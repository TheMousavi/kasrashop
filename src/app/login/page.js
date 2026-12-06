"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import ThemeToggle from "@/components/ThemeToggle";

function LoginFormContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";
  const isExpired = searchParams.get("expired") === "true";
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  {isExpired && (
  <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-bold">
    ⏳ نشست کاربری شما به دلیل عدم فعالیت به پایان رسید. لطفاً مجدداً وارد شوید.
  </div>
)}
  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await signIn("credentials", {
        redirect: false,
        email: email.trim().toLowerCase(),
        password,
      });

      if (res?.error) {
        if (res.error.includes("مسدود")) {
          setError(res.error);
        } else {
          setError("ایمیل یا رمز عبور واردشده نادرست است.");
        }
        setLoading(false);
        return;
      }

      router.push(callbackUrl);
      router.refresh();
    } catch {
      setError("خطا در برقراری ارتباط با سرور. لطفاً دوباره تلاش کنید.");
      setLoading(false);
    }
  };

  return (
    
    <div
      dir="rtl"
      className="min-h-screen w-full flex flex-col bg-gray-50 text-gray-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300 text-start"
    >
      {/* نوار بالای صفحه: لوگو، تغییر تم روشن/تاریک و بازگشت */}
      <header className="w-full px-4 sm:px-8 py-4 flex items-center justify-between max-w-6xl mx-auto">
        <Link
          href="/"
          className="text-xl sm:text-2xl font-black tracking-tight text-blue-600 dark:text-blue-400"
        >
          KasraShop
        </Link>

        <div className="flex items-center gap-3">
          <ThemeToggle />
          <Link
            href="/"
            className="px-3.5 py-2 rounded-xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 text-xs font-bold text-gray-700 dark:text-slate-200 hover:border-blue-400 dark:hover:border-blue-600 transition"
          >
            بازگشت به فروشگاه ←
          </Link>
        </div>
      </header>

      {/* محتوای اصلی دو ستونه */}
      <main className="flex-1 flex items-center justify-center px-4 py-6 sm:py-10">
        <div className="w-full max-w-5xl bg-white dark:bg-slate-900 rounded-3xl border border-gray-200/80 dark:border-slate-800 shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 transition-colors">
          {/* ستون راست: پنل برندینگ و مزایا */}
          <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 p-8 text-white flex-col justify-between relative overflow-hidden">
            <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-20 -right-12 w-56 h-56 rounded-full bg-indigo-400/20 blur-2xl" />

            <div className="relative z-10 space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-bold">
                حساب کاربری یکپارچه
              </span>
              <h2 className="text-2xl font-extrabold leading-snug">
                خوش آمدید! به دنیای خرید هوشمند قدم بگذارید
              </h2>
              <p className="text-xs text-blue-100 leading-relaxed">
                با ورود به حساب کاربری خود، به سبد خرید، پیگیری لحظه‌ای سفارش‌ها، کدهای تخفیف اختصاصی و لیست علاقه‌مندی‌ها دسترسی خواهید داشت.
              </p>
            </div>

            <div className="relative z-10 space-y-3 pt-8 border-t border-white/15 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center font-bold">
                  ✓
                </span>
                <span>ضمانت اصالت و سلامت فیزیکی تمام کالاها</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center font-bold">
                  ✓
                </span>
                <span>پردازش و ارسال سریع به سراسر کشور</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center font-bold">
                  ✓
                </span>
                <span>پشتیبانی پاسخ‌گو و پیگیری آنلاین سفارش‌ها</span>
              </div>
            </div>
          </div>

          {/* ستون چپ: فرم ورود */}
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-6">
            {/* سوئیچر تب ورود / ثبت‌نام */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-gray-100 dark:bg-slate-800 border border-gray-200/60 dark:border-slate-700/60">
              <div className="py-2.5 text-center rounded-xl bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 font-extrabold text-xs sm:text-sm shadow-2xs">
                ورود به حساب
              </div>
              <Link
                href={`/register${
                  callbackUrl !== "/dashboard"
                    ? `?callbackUrl=${encodeURIComponent(callbackUrl)}`
                    : ""
                }`}
                className="py-2.5 text-center rounded-xl text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white font-bold text-xs sm:text-sm transition"
              >
                ایجاد حساب جدید
              </Link>
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
                ورود به حساب کاربری
              </h1>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                برای ادامه، ایمیل و رمز عبور حساب کاربری خود را وارد کنید.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                  نشانی ایمیل
                </label>
                <div className="relative">
                  <input
                    type="email"
                    required
                    dir="ltr"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="example@email.com"
                    className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-gray-700 dark:text-slate-300">
                    رمز عبور
                  </label>
                </div>
                <div className="relative">
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    dir="ltr"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••••"
                    className="w-full pl-11 pr-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "مخفی کردن رمز" : "نمایش رمز"}
                    className="absolute inset-y-0 left-3 flex items-center text-gray-400 hover:text-gray-600 dark:text-slate-400 dark:hover:text-slate-200 cursor-pointer"
                  >
                    {showPassword ? (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M3.98 8.223A10.477 10.477 0 001.934 12C3.226 16.338 7.244 19.5 12 19.5c.993 0 1.953-.138 2.863-.395M6.228 6.228A10.45 10.45 0 0112 4.5c4.756 0 8.773 3.162 10.065 7.498a10.523 10.523 0 01-4.293 5.774M6.228 6.228L3 3m3.228 3.228l3.65 3.65m7.894 7.894L21 21m-3.228-3.228l-3.65-3.65m0 0a3 3 0 10-4.243-4.243m4.242 4.242L9.88 9.88"
                        />
                      </svg>
                    ) : (
                      <svg
                        className="w-5 h-5"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                        strokeWidth={1.8}
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M2.036 12.322a1.012 1.012 0 010-.639C3.423 7.51 7.36 4.5 12 4.5c4.638 0 8.573 3.007 9.963 7.178.07.207.07.431 0 .639C20.577 16.49 16.64 19.5 12 19.5c-4.638 0-8.573-3.007-9.963-7.178z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M15 12a3 3 0 11-6 0 3 3 0 016 0z"
                        />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="flex items-center justify-between pt-1">
                <label className="flex items-center gap-2 text-xs text-gray-600 dark:text-slate-300 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={rememberMe}
                    onChange={(e) => setRememberMe(e.target.checked)}
                    className="w-4 h-4 rounded text-blue-600 border-gray-300 dark:border-slate-600 cursor-pointer"
                  />
                  <span>مرا به خاطر بسپار</span>
                </label>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition cursor-pointer"
              >
                {loading ? "در حال ورود به حساب..." : "ورود به حساب کاربری"}
              </button>
            </form>

            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 text-center text-xs text-gray-500 dark:text-slate-400">
              هنوز حساب کاربری ندارید؟{" "}
              <Link
                href={`/register${
                  callbackUrl !== "/dashboard"
                    ? `?callbackUrl=${encodeURIComponent(callbackUrl)}`
                    : ""
                }`}
                className="font-extrabold text-blue-600 dark:text-blue-400 hover:underline"
              >
                ثبت‌نام سریع در فروشگاه ←
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="min-h-screen w-full bg-gray-50 dark:bg-slate-950 flex items-center justify-center text-sm text-gray-500 dark:text-slate-400"
        >
          در حال بارگذاری صفحه ورود...
        </div>
      }
    >
      <LoginFormContent />
    </Suspense>
  );
}