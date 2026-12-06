"use client";

import { useState, useEffect } from "react";

export default function ContactPage() {
  const [settings, setSettings] = useState({
    siteName: "KasraShop",
    phone: "۰۲۱-۱۲۳۴۵۶۷۸",
    email: "support@kasrashop.ir",
    address: "تهران، خیابان ولیعصر، مرکز فناوری و تجارت",
  });

  const [formData, setFormData] = useState({
    fullName: "",
    contact: "",
    subject: "پشتیبانی و پیگیری سفارش",
    message: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    fetch("/api/settings")
      .then(async (res) => {
        const text = await res.text();
        return text ? JSON.parse(text) : {};
      })
      .then((data) => {
        const s = data.setting || data.settings || data;
        if (s && typeof s === "object") {
          setSettings((prev) => ({
            siteName: s.siteName || prev.siteName,
            phone: s.phone || prev.phone,
            email: s.email || prev.email,
            address: s.address || prev.address,
          }));
        }
      })
      .catch(() => {});
  }, []);

  const handleSubmit = (e) => {
    e.preventDefault();
    setSubmitting(true);
    setTimeout(() => {
      setSubmitting(false);
      setSubmitted(true);
      setFormData({
        fullName: "",
        contact: "",
        subject: "پشتیبانی و پیگیری سفارش",
        message: "",
      });
    }, 600);
  };

  const openLiveChat = () => {
    window.dispatchEvent(new Event("open-online-support"));
  };

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* بنر بالای صفحه */}
      <div className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div className="space-y-1.5">
          <h1 className="text-xl sm:text-2xl font-extrabold text-gray-800 dark:text-white">
            ارتباط با ما و پشتیبانی مشتریان
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
            تیم پشتیبانی {settings.siteName} همه روزه آماده پاسخگویی به سوالات، پیشنهادها و پیگیری سفارش‌های شماست.
          </p>
        </div>

        <button
          type="button"
          onClick={openLiveChat}
          className="px-5 py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition cursor-pointer shadow-sm"
        >
          شروع گفتگوی آنلاین با پشتیبان ←
        </button>
      </div>

      {/* کارت‌های اطلاعات تماس */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-2 transition-colors">
          <span className="text-xs font-bold text-blue-600 dark:text-blue-400">
            تلفن تماس و پشتیبانی
          </span>
          <div className="text-base font-extrabold text-gray-800 dark:text-white font-mono">
            {settings.phone}
          </div>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            پاسخگویی شنبه تا پنج‌شنبه از ساعت ۹ الی ۱۸
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-2 transition-colors">
          <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400">
            پست الکترونیک (ایمیل)
          </span>
          <div className="text-base font-extrabold text-gray-800 dark:text-white font-mono">
            {settings.email}
          </div>
          <p className="text-xs text-gray-500 dark:text-slate-400">
            پاسخگویی ۲۴ ساعته به مکاتبات و درخواست‌های سازمانی
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-2 transition-colors">
          <span className="text-xs font-bold text-amber-600 dark:text-amber-400">
            نشانی دفتر مرکزی
          </span>
          <div className="text-sm font-bold text-gray-800 dark:text-white leading-relaxed">
            {settings.address}
          </div>
        </div>
      </div>

      {/* فرم ارسال پیام مستقیم */}
      <form
        onSubmit={handleSubmit}
        className="bg-white dark:bg-slate-900 p-6 sm:p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-5 transition-colors"
      >
        <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
          ارسال پیام مستقیم به مدیریت و پشتیبانی
        </h2>

        {submitted && (
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 text-xs sm:text-sm font-medium">
            پیام شما با موفقیت ثبت شد. کارشناسان ما در اسرع وقت با شما تماس خواهند گرفت.
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
              نام و نام خانوادگی
            </label>
            <input
              type="text"
              required
              value={formData.fullName}
              onChange={(e) =>
                setFormData({ ...formData, fullName: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
              شماره موبایل یا ایمیل
            </label>
            <input
              type="text"
              required
              dir="ltr"
              value={formData.contact}
              onChange={(e) =>
                setFormData({ ...formData, contact: e.target.value })
              }
              placeholder="09123456789"
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
              موضوع پیام
            </label>
            <select
              value={formData.subject}
              onChange={(e) =>
                setFormData({ ...formData, subject: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="پشتیبانی و پیگیری سفارش">
                پشتیبانی و پیگیری سفارش
              </option>
              <option value="مشاوره پیش از خرید">مشاوره پیش از خرید</option>
              <option value="پیشنهادات و انتقادات">پیشنهادات و انتقادات</option>
              <option value="همکاری و فروش سازمانی">
                همکاری و فروش سازمانی
              </option>
            </select>
          </div>

          <div className="sm:col-span-3">
            <label className="block text-xs font-bold text-gray-700 dark:text-slate-300 mb-1.5">
              متن پیام شما
            </label>
            <textarea
              rows={4}
              required
              value={formData.message}
              onChange={(e) =>
                setFormData({ ...formData, message: e.target.value })
              }
              placeholder="توضیحات یا شماره سفارش خود را بنویسید..."
              className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={submitting}
            className="px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition cursor-pointer"
          >
            {submitting ? "در حال ارسال..." : "ارسال پیام به پشتیبانی"}
          </button>
        </div>
      </form>
    </div>
  );
}