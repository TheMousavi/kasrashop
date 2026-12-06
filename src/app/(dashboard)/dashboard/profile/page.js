"use client";

import { useState, useEffect } from "react";

const PERSIAN_MONTHS = [
  { value: "01", label: "فروردین" },
  { value: "02", label: "اردیبهشت" },
  { value: "03", label: "خرداد" },
  { value: "04", label: "تیر" },
  { value: "05", label: "مرداد" },
  { value: "06", label: "شهریور" },
  { value: "07", label: "مهر" },
  { value: "08", label: "آبان" },
  { value: "09", label: "آذر" },
  { value: "10", label: "دی" },
  { value: "11", label: "بهمن" },
  { value: "12", label: "اسفند" },
];

export default function UserProfileVerificationPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [statusMessage, setStatusMessage] = useState({ type: "", text: "" });

  const [formData, setFormData] = useState({
    firstName: "",
    lastName: "",
    nationalCode: "",
    birthDate: { day: "", month: "", year: "" },
    postalCode: "",
    cardNumber: "",
    shebaNumber: "",
    phone: "",
    email: "",
    isPhoneVerified: false,
    isEmailVerified: false,
    verificationLevel: "BASIC",
  });

  // وضعیت ارسال کد تایید موبایل و ایمیل
  const [otpModal, setOtpModal] = useState({
    open: false,
    target: "", // "phone" | "email"
    generatedCode: "",
    inputCode: "",
    verifying: false,
  });

  useEffect(() => {
    fetch("/api/user/profile")
      .then((res) => res.json())
      .then((data) => {
        if (data.user) {
          const u = data.user;
          setFormData({
            firstName: u.firstName || "",
            lastName: u.lastName || "",
            nationalCode: u.nationalCode || "",
            birthDate: {
              day: u.birthDate?.day || "",
              month: u.birthDate?.month || "",
              year: u.birthDate?.year || "",
            },
            postalCode: u.postalCode || "",
            cardNumber: u.cardNumber || "",
            shebaNumber: u.shebaNumber || "",
            phone: u.phone || "",
            email: u.email || "",
            isPhoneVerified: Boolean(u.isPhoneVerified),
            isEmailVerified: Boolean(u.isEmailVerified),
            verificationLevel: u.verificationLevel || "BASIC",
          });
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setStatusMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const data = await res.json();

      if (!res.ok) {
        setStatusMessage({
          type: "error",
          text: data.message || "خطا در ثبت اطلاعات",
        });
      } else {
        setFormData((prev) => ({
          ...prev,
          isPhoneVerified: Boolean(data.user?.isPhoneVerified),
          isEmailVerified: Boolean(data.user?.isEmailVerified),
          verificationLevel: data.user?.verificationLevel || prev.verificationLevel,
        }));
        setStatusMessage({
          type: "success",
          text: data.message || "اطلاعات هویتی با موفقیت ذخیره شد.",
        });
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "خطا در برقراری ارتباط با سرور",
      });
    } finally {
      setSaving(false);
    }
  };

  const startContactVerification = (target) => {
    const targetValue = target === "phone" ? formData.phone : formData.email;
    if (!targetValue.trim()) {
      setStatusMessage({
        type: "error",
        text:
          target === "phone"
            ? "ابتدا شماره تلفن همراه خود را وارد کنید."
            : "ابتدا آدرس ایمیل خود را وارد کنید.",
      });
      return;
    }

    const demoOtp = String(Math.floor(10000 + Math.random() * 90000));
    setOtpModal({
      open: true,
      target,
      generatedCode: demoOtp,
      inputCode: "",
      verifying: false,
    });
  };

  const submitContactOtp = async (e) => {
    e.preventDefault();
    if (otpModal.inputCode.trim() !== otpModal.generatedCode) {
      setStatusMessage({
        type: "error",
        text: "کد تایید وارد شده مطابقت ندارد.",
      });
      return;
    }

    setOtpModal((prev) => ({ ...prev, verifying: true }));
    try {
      const res = await fetch("/api/user/profile", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "VERIFY_CONTACT",
          target: otpModal.target,
          value: otpModal.target === "phone" ? formData.phone : formData.email,
          code: otpModal.inputCode,
        }),
      });
      const data = await res.json();

      if (res.ok && data.user) {
        setFormData((prev) => ({
          ...prev,
          isPhoneVerified: Boolean(data.user.isPhoneVerified),
          isEmailVerified: Boolean(data.user.isEmailVerified),
          verificationLevel: data.user.verificationLevel || prev.verificationLevel,
        }));
        setStatusMessage({ type: "success", text: data.message });
        setOtpModal({
          open: false,
          target: "",
          generatedCode: "",
          inputCode: "",
          verifying: false,
        });
      }
    } finally {
      setOtpModal((prev) => ({ ...prev, verifying: false }));
    }
  };

  // محاسبه درصد تکمیل پروفایل
  const completionChecks = [
    Boolean(formData.firstName),
    Boolean(formData.lastName),
    Boolean(formData.nationalCode),
    Boolean(formData.birthDate.day && formData.birthDate.month),
    Boolean(formData.postalCode),
    Boolean(formData.cardNumber),
    Boolean(formData.shebaNumber),
    Boolean(formData.isPhoneVerified || formData.isEmailVerified),
  ];
  const completionPercent = Math.round(
    (completionChecks.filter(Boolean).length / completionChecks.length) * 100
  );

  const levelBadge =
    formData.verificationLevel === "GOLD"
      ? {
          label: "سطح احراز هویت طلایی (کامل)",
          color: "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
        }
      : formData.verificationLevel === "SILVER"
      ? {
          label: "سطح احراز هویت نقره‌ای (میانی)",
          color: "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
        }
      : {
          label: "سطح احراز هویت پایه",
          color: "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
        };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-gray-100 dark:border-slate-800 text-center text-sm text-gray-500">
        در حال بارگذاری اطلاعات حساب کاربری...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* کارت وضعیت احراز هویت */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-white">
              اطلاعات هویتی و سطح احراز هویت
            </h1>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
              ثبت‌نام اولیه با ایمیل یا موبایل انجام می‌شود؛ با تکمیل اطلاعات زیر سطح احراز هویت طلایی و کارت‌های هدیه ویژه فعال می‌گردد.
            </p>
          </div>

          <span
            className={`px-3.5 py-1.5 rounded-full text-xs font-extrabold border ${levelBadge.color}`}
          >
            {levelBadge.label}
          </span>
        </div>

        {/* نوار پیشرفت تکمیل اطلاعات */}
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="text-gray-600 dark:text-slate-300">
              درصد تکمیل اطلاعات هویتی و بانکی
            </span>
            <span className="text-blue-600 dark:text-blue-400">
              {completionPercent.toLocaleString("fa-IR")}٪
            </span>
          </div>
          <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-gradient-to-l from-blue-600 to-emerald-500 rounded-full transition-all duration-500"
              style={{ width: `${completionPercent}%` }}
            />
          </div>
        </div>
      </div>

      {statusMessage.text && (
        <div
          className={`p-4 rounded-2xl text-xs sm:text-sm font-bold border ${
            statusMessage.type === "error"
              ? "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
              : "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* پنجره تایید کد موبایل / ایمیل */}
      {otpModal.open && (
        <form
          onSubmit={submitContactOtp}
          className="bg-blue-50/90 dark:bg-blue-950/40 p-5 rounded-3xl border border-blue-200 dark:border-blue-800 space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs sm:text-sm font-extrabold text-blue-900 dark:text-blue-200">
              تایید{" "}
              {otpModal.target === "phone" ? "شماره تلفن همراه" : "آدرس ایمیل"}
            </div>
            <span className="text-xs font-mono font-bold px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400">
              کد تایید ارسال‌شده: {otpModal.generatedCode}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <input
              type="text"
              dir="ltr"
              required
              maxLength={6}
              value={otpModal.inputCode}
              onChange={(e) =>
                setOtpModal({ ...otpModal, inputCode: e.target.value })
              }
              placeholder="کد ۵ رقمی را وارد کنید..."
              className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-900 border border-blue-300 dark:border-blue-700 text-sm font-mono text-center tracking-widest text-gray-800 dark:text-white focus:outline-none"
            />
            <button
              type="submit"
              disabled={otpModal.verifying}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
            >
              تایید نهایی
            </button>
            <button
              type="button"
              onClick={() =>
                setOtpModal({
                  open: false,
                  target: "",
                  generatedCode: "",
                  inputCode: "",
                  verifying: false,
                })
              }
              className="px-4 py-2.5 rounded-xl bg-white dark:bg-slate-800 text-gray-600 dark:text-slate-300 text-xs font-bold cursor-pointer"
            >
              انصراف
            </button>
          </div>
        </form>
      )}

      {/* فرم اصلی اطلاعات هویتی، تماس و بانکی */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-6 transition-colors"
      >
        {/* بخش ۱: تایید راه‌های ارتباطی */}
        <div className="space-y-4">
          <h2 className="font-extrabold text-sm text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-2.5">
            ۱. تایید شماره تلفن همراه و ایمیل
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* شماره موبایل */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                  شماره تلفن همراه
                </label>
                {formData.isPhoneVerified ? (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ✓ تایید شده
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    در انتظار تایید
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="tel"
                  dir="ltr"
                  value={formData.phone}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      phone: e.target.value,
                      isPhoneVerified: false,
                    })
                  }
                  placeholder="09123456789"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {!formData.isPhoneVerified && (
                  <button
                    type="button"
                    onClick={() => startContactVerification("phone")}
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    تایید شماره
                  </button>
                )}
              </div>
            </div>

            {/* آدرس ایمیل */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-bold text-gray-700 dark:text-slate-300">
                  آدرس ایمیل
                </label>
                {formData.isEmailVerified ? (
                  <span className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
                    ✓ تایید شده
                  </span>
                ) : (
                  <span className="text-[11px] font-bold text-amber-600 dark:text-amber-400">
                    در انتظار تایید
                  </span>
                )}
              </div>
              <div className="flex gap-2">
                <input
                  type="email"
                  dir="ltr"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      email: e.target.value,
                      isEmailVerified: false,
                    })
                  }
                  placeholder="example@email.com"
                  className="flex-1 px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {!formData.isEmailVerified && (
                  <button
                    type="button"
                    onClick={() => startContactVerification("email")}
                    className="px-3.5 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold whitespace-nowrap cursor-pointer"
                  >
                    تایید ایمیل
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* بخش ۲: مشخصات هویتی و کد پستی */}
        <div className="space-y-4">
          <h2 className="font-extrabold text-sm text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-2.5">
            ۲. مشخصات هویتی و محل سکونت
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {/* نام */}
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                نام
              </label>
              <input
                type="text"
                value={formData.firstName}
                onChange={(e) =>
                  setFormData({ ...formData, firstName: e.target.value })
                }
                placeholder="مثال: امیرحسین"
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* نام خانوادگی */}
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                نام خانوادگی
              </label>
              <input
                type="text"
                value={formData.lastName}
                onChange={(e) =>
                  setFormData({ ...formData, lastName: e.target.value })
                }
                placeholder="مثال: موسوی"
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* کد ملی */}
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                کد ملی (۱۰ رقمی)
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={10}
                value={formData.nationalCode}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    nationalCode: e.target.value.replace(/\D/g, ""),
                  })
                }
                placeholder="0012345678"
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* کد پستی */}
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                کد پستی (۱۰ رقمی)
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={10}
                value={formData.postalCode}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    postalCode: e.target.value.replace(/\D/g, ""),
                  })
                }
                placeholder="1234567890"
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            {/* تاریخ تولد (برای فعال‌سازی کارت هدیه تولد) */}
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                تاریخ تولد (جهت دریافت خودکار کارت هدیه زادروز)
              </label>
              <div className="grid grid-cols-3 gap-2">
                <select
                  value={formData.birthDate.day}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      birthDate: { ...formData.birthDate, day: e.target.value },
                    })
                  }
                  className="px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs sm:text-sm"
                >
                  <option value="">روز</option>
                  {Array.from({ length: 31 }, (_, i) => {
                    const d = String(i + 1).padStart(2, "0");
                    return (
                      <option key={d} value={d}>
                        {(i + 1).toLocaleString("fa-IR")}
                      </option>
                    );
                  })}
                </select>

                <select
                  value={formData.birthDate.month}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      birthDate: {
                        ...formData.birthDate,
                        month: e.target.value,
                      },
                    })
                  }
                  className="px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs sm:text-sm"
                >
                  <option value="">ماه</option>
                  {PERSIAN_MONTHS.map((m) => (
                    <option key={m.value} value={m.value}>
                      {m.label}
                    </option>
                  ))}
                </select>

                <select
                  value={formData.birthDate.year}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      birthDate: {
                        ...formData.birthDate,
                        year: e.target.value,
                      },
                    })
                  }
                  className="px-3 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs sm:text-sm"
                >
                  <option value="">سال</option>
                  {Array.from({ length: 70 }, (_, i) => {
                    const y = String(1390 - i);
                    return (
                      <option key={y} value={y}>
                        {y}
                      </option>
                    );
                  })}
                </select>
              </div>
            </div>
          </div>
        </div>

        {/* بخش ۳: اطلاعات بانکی جهت استرداد وجه و تسویه */}
        <div className="space-y-4">
          <h2 className="font-extrabold text-sm text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-2.5">
            ۳. اطلاعات حساب بانکی (جهت بازگشت وجه سریع)
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                شماره کارت بانکی (۱۶ رقمی)
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={16}
                value={formData.cardNumber}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    cardNumber: e.target.value.replace(/\D/g, ""),
                  })
                }
                placeholder="6037997100000000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono tracking-wider focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
                شماره شبا (همراه با IR)
              </label>
              <input
                type="text"
                dir="ltr"
                maxLength={26}
                value={formData.shebaNumber}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    shebaNumber: e.target.value.toUpperCase().replace(/\s+/g, ""),
                  })
                }
                placeholder="IR060170000000100000000000"
                className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>
        </div>

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={saving}
            className="px-7 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold shadow-sm transition cursor-pointer"
          >
            {saving ? "در حال ذخیره اطلاعات..." : "ذخیره و به‌روزرسانی اطلاعات هویتی"}
          </button>
        </div>
      </form>
    </div>
  );
}