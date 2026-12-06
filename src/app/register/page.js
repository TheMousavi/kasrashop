"use client";

import { useState, Suspense } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import ThemeToggle from "@/components/ThemeToggle";

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `خطای سرور (کد: ${res.status})` };
  }
}

function toEnglishDigits(str = "") {
  return String(str)
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d));
}

function getPasswordStrength(pwd) {
  if (!pwd) return { score: 0, label: "", color: "bg-gray-200 dark:bg-slate-700" };
  let score = 0;
  if (pwd.length >= 6) score += 1;
  if (pwd.length >= 8 && /[A-Za-z]/.test(pwd) && /\d/.test(pwd)) score += 1;
  if (/[^A-Za-z0-9]/.test(pwd) || (/[A-Z]/.test(pwd) && /[a-z]/.test(pwd))) {
    score += 1;
  }

  if (score <= 1) {
    return { score: 1, label: "ضعیف", color: "bg-rose-500" };
  }
  if (score === 2) {
    return { score: 2, label: "متوسط", color: "bg-amber-500" };
  }
  return { score: 3, label: "قوی و ایمن", color: "bg-emerald-500" };
}



function RegisterFormContent() {
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") || "/dashboard";

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const strength = getPasswordStrength(formData.password);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");

    const firstName = formData.firstName.trim();
    const lastName = formData.lastName.trim();
    const emailVal = toEnglishDigits(formData.email).trim().toLowerCase();
    const phoneVal = toEnglishDigits(formData.phone)
      .trim()
      .replace(/\s+|-/g, "");

    if (firstName.length < 2) {
      setError("لطفاً نام خود را به صورت معتبر وارد کنید (حداقل ۲ کاراکتر).");
      return;
    }

    if (lastName.length < 2) {
      setError("لطفاً نام خانوادگی خود را به صورت معتبر وارد کنید (حداقل ۲ کاراکتر).");
      return;
    }

    if (!emailVal && !phoneVal) {
      setError("وارد کردن نشانی ایمیل یا شماره موبایل (حداقل یکی) الزامی است.");
      return;
    }

    if (emailVal && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(emailVal)) {
      setError("فرمت نشانی ایمیل وارد شده صحیح نیست.");
      return;
    }

    if (phoneVal && !/^09\d{9}$/.test(phoneVal)) {
      setError("شماره موبایل باید ۱۱ رقم و با 09 شروع شود.");
      return;
    }

    if (formData.password.length < 6) {
      setError("رمز عبور باید حداقل ۶ کاراکتر باشد.");
      return;
    }

    if (formData.password !== formData.confirmPassword) {
      setError("رمز عبور و تکرار آن با یکدیگر مطابقت ندارند.");
      return;
    }

    setLoading(true);

    try {
      const payload = {
        firstName,
        lastName,
        name: `${firstName} ${lastName}`.trim(),
        email: emailVal || undefined,
        phone: phoneVal || undefined,
        contact: emailVal || phoneVal,
        password: formData.password,
      };

      let res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (res.status === 404) {
        res = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setError(data.message || "خطا در ایجاد حساب کاربری.");
        setLoading(false);
        return;
      }

      // ورود خودکار کاربر بلافاصله پس از ثبت‌نام موفق
      const signInRes = await signIn("credentials", {
        redirect: false,
        email: emailVal || phoneVal,
        phone: phoneVal,
        identifier: emailVal || phoneVal,
        password: formData.password,
      });

      if (signInRes?.ok) {
        router.push(callbackUrl);
        router.refresh();
      } else {
        router.push(
          `/login?callbackUrl=${encodeURIComponent(callbackUrl)}`
        );
      }
    } catch {
      setError("خطا در برقراری ارتباط با سرور.");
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
          {/* ستون راست: پنل معرفی عضویت */}
          <div className="hidden lg:flex lg:col-span-5 bg-gradient-to-br from-emerald-600 via-teal-600 to-blue-700 p-8 text-white flex-col justify-between relative overflow-hidden">
            <div className="absolute -top-16 -left-16 w-48 h-48 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-20 -right-12 w-56 h-56 rounded-full bg-teal-300/20 blur-2xl" />

            <div className="relative z-10 space-y-4">
              <span className="inline-block px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-xs font-bold">
                عضویت رایگان در کمتر از ۳۰ ثانیه
              </span>
              <h2 className="text-2xl font-extrabold leading-snug">
                به جمع مشتریان ویژه KasraShop بپیوندید
              </h2>
              <p className="text-xs text-emerald-50 leading-relaxed">
                با ایجاد حساب کاربری، سبد خرید شما در تمام دستگاه‌ها ذخیره می‌شود و می‌توانید آدرس‌های تحویل سفارش را برای خریدهای سریع‌تر مدیریت کنید.
              </p>
            </div>

            <div className="relative z-10 space-y-3 pt-8 border-t border-white/15 text-xs">
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center font-bold">
                  ۱
                </span>
                <span>ثبت‌نام سریع و ورود خودکار به پنل کاربری</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center font-bold">
                  ۲
                </span>
                <span>دسترسی به کدهای تخفیف جشنواره‌ای</span>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="w-6 h-6 rounded-lg bg-white/15 flex items-center justify-center font-bold">
                  ۳
                </span>
                <span>ذخیره کالاهای مورد علاقه و مقایسه سریع</span>
              </div>
            </div>
          </div>

          {/* ستون چپ: فرم ثبت‌نام */}
          <div className="lg:col-span-7 p-6 sm:p-10 space-y-5">
            {/* سوئیچر تب ورود / ثبت‌نام */}
            <div className="grid grid-cols-2 p-1 rounded-2xl bg-gray-100 dark:bg-slate-800 border border-gray-200/60 dark:border-slate-700/60">
              <Link
                href={`/login${
                  callbackUrl !== "/dashboard"
                    ? `?callbackUrl=${encodeURIComponent(callbackUrl)}`
                    : ""
                }`}
                className="py-2.5 text-center rounded-xl text-gray-500 dark:text-slate-400 hover:text-gray-800 dark:hover:text-white font-bold text-xs sm:text-sm transition"
              >
                ورود به حساب
              </Link>
              <div className="py-2.5 text-center rounded-xl bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 font-extrabold text-xs sm:text-sm shadow-2xs">
                ایجاد حساب جدید
              </div>
            </div>

            <div>
              <h1 className="text-xl font-extrabold text-gray-900 dark:text-white">
                ساخت حساب کاربری جدید
              </h1>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                نام، نام خانوادگی و ایمیل یا شماره موبایل خود را وارد کنید.
              </p>
            </div>

            {error && (
              <div className="p-3.5 rounded-2xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 text-xs font-medium flex items-center gap-2">
                <span>⚠️</span>
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              {/* نام و نام خانوادگی به صورت جداگانه */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                    نام
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.firstName}
                    onChange={(e) =>
                      setFormData({ ...formData, firstName: e.target.value })
                    }
                    placeholder="مثال: علی"
                    className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                    نام خانوادگی
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.lastName}
                    onChange={(e) =>
                      setFormData({ ...formData, lastName: e.target.value })
                    }
                    placeholder="مثال: رضایی"
                    className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                  />
                </div>
              </div>

              {/* نشانی ایمیل و شماره موبایل (تکمیل حداقل یکی کافی است) */}
              <div className="space-y-1.5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                      نشانی ایمیل
                    </label>
                    <input
                      type="email"
                      dir="ltr"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      placeholder="example@email.com"
                      className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                      شماره موبایل
                    </label>
                    <input
                      type="tel"
                      dir="ltr"
                      maxLength={11}
                      value={formData.phone}
                      onChange={(e) =>
                        setFormData({ ...formData, phone: e.target.value })
                      }
                      placeholder="09123456789"
                      className="w-full px-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
                    />
                  </div>
                </div>
                <p className="text-[11px] text-gray-400 dark:text-slate-400">
                  وارد کردن حداقل یکی از موارد ایمیل یا شماره موبایل برای ثبت‌نام اولیه کافی است.
                </p>
              </div>

{/* رمز عبور و تکرار آن */}
<div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
  {/* باکس رمز عبور */}
  <div>
    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
      رمز عبور
    </label>
    <div className="relative">
      <input
        type={showPassword ? "text" : "password"}
        required
        dir="ltr"
        value={formData.password}
        onChange={(e) =>
          setFormData({ ...formData, password: e.target.value })
        }
        placeholder="حداقل ۶ کاراکتر"
        className="w-full pl-11 pr-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
      />
      <button
        type="button"
        onClick={() => setShowPassword((prev) => !prev)}
        aria-label={showPassword ? "مخفی کردن رمز عبور" : "نمایش رمز عبور"}
        className="absolute inset-y-0 left-3 flex items-center text-gray-400 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition cursor-pointer"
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

  {/* باکس تکرار رمز عبور */}
  <div>
    <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
      تکرار رمز عبور
    </label>
    <div className="relative">
      <input
        type={showConfirmPassword ? "text" : "password"}
        required
        dir="ltr"
        value={formData.confirmPassword}
        onChange={(e) =>
          setFormData({
            ...formData,
            confirmPassword: e.target.value,
          })
        }
        placeholder="تکرار رمز عبور"
        className="w-full pl-11 pr-4 py-3 rounded-2xl bg-gray-50 dark:bg-slate-800/90 border border-gray-200 dark:border-slate-700 text-gray-900 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
      />
      <button
        type="button"
        onClick={() => setShowConfirmPassword((prev) => !prev)}
        aria-label={
          showConfirmPassword ? "مخفی کردن تکرار رمز" : "نمایش تکرار رمز"
        }
        className="absolute inset-y-0 left-3 flex items-center text-gray-400 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 transition cursor-pointer"
      >
        {showConfirmPassword ? (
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
</div>

              {/* نشانگر امنیت رمز عبور */}
              {formData.password && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-gray-400 dark:text-slate-400">
                      امنیت رمز عبور:
                    </span>
                    <span className="font-bold text-gray-700 dark:text-slate-200">
                      {strength.label}
                    </span>
                  </div>
                  <div className="grid grid-cols-3 gap-1.5 h-1.5">
                    {[1, 2, 3].map((step) => (
                      <div
                        key={step}
                        className={`rounded-full transition-colors ${
                          strength.score >= step
                            ? strength.color
                            : "bg-gray-200 dark:bg-slate-700"
                        }`}
                      />
                    ))}
                  </div>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-sm shadow-md shadow-blue-600/20 transition cursor-pointer"
              >
                {loading
                  ? "در حال ساخت حساب و ورود..."
                  : "تکمیل ثبت‌نام و ورود به حساب"}
              </button>
            </form>

            <div className="pt-4 border-t border-gray-100 dark:border-slate-800 text-center text-xs text-gray-500 dark:text-slate-400">
              قبلاً ثبت‌نام کرده‌اید؟{" "}
              <Link
                href={`/login${
                  callbackUrl !== "/dashboard"
                    ? `?callbackUrl=${encodeURIComponent(callbackUrl)}`
                    : ""
                }`}
                className="font-extrabold text-blue-600 dark:text-blue-400 hover:underline"
              >
                وارد حساب کاربری شوید ←
              </Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div
          dir="rtl"
          className="min-h-screen w-full bg-gray-50 dark:bg-slate-950 flex items-center justify-center text-sm text-gray-500 dark:text-slate-400"
        >
          در حال بارگذاری صفحه ثبت‌نام...
        </div>
      }
    >
      <RegisterFormContent />
    </Suspense>
  );
}