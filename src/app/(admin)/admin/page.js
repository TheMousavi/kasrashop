"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const STATUS_MAP = {
  PENDING: {
    label: "در انتظار بررسی",
    style:
      "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-950/50 dark:text-amber-300 dark:border-amber-800",
  },
  PROCESSING: {
    label: "در حال پردازش",
    style:
      "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-950/50 dark:text-blue-300 dark:border-blue-800",
  },
  SHIPPED: {
    label: "ارسال شده",
    style:
      "bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/50 dark:text-indigo-300 dark:border-indigo-800",
  },
  DELIVERED: {
    label: "تحویل داده شده",
    style:
      "bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/50 dark:text-emerald-300 dark:border-emerald-800",
  },
  CANCELLED: {
    label: "لغو شده",
    style:
      "bg-red-50 text-red-600 border-red-200 dark:bg-red-950/50 dark:text-red-300 dark:border-red-800",
  },
};

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return {};
  }
}

export default function AdminDashboardPage() {
  const [orders, setOrders] = useState([]);
  const [products, setProducts] = useState([]);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([
      fetch("/api/orders").then(parseSafeJson).catch(() => ({})),
      fetch("/api/products").then(parseSafeJson).catch(() => ({})),
      fetch("/api/users").then(parseSafeJson).catch(() => ({})),
    ])
      .then(([ordersData, productsData, usersData]) => {
        setOrders(
          Array.isArray(ordersData.orders)
            ? ordersData.orders
            : Array.isArray(ordersData)
            ? ordersData
            : []
        );
        setProducts(
          Array.isArray(productsData.products)
            ? productsData.products
            : Array.isArray(productsData)
            ? productsData
            : []
        );
        setUsers(
          Array.isArray(usersData.users)
            ? usersData.users
            : Array.isArray(usersData)
            ? usersData
            : []
        );
      })
      .finally(() => setLoading(false));
  }, []);

  const totalRevenue = orders
    .filter((o) => o.status !== "CANCELLED")
    .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const pendingOrdersCount = orders.filter(
    (o) => o.status === "PENDING"
  ).length;

  const lowStockCount = products.filter((p) => (p.stock || 0) <= 3).length;

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* هدر داشبورد */}
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            داشبورد مدیریت فروشگاه
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            نمای کلی فروش، وضعیت انبار، سفارش‌های جدید و دسترسی سریع به بخش‌های مدیریتی
          </p>
        </div>

        <Link
          href="/admin/products"
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
        >
          + افزودن محصول جدید
        </Link>
      </div>

      {/* کارت‌های آماری */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <span className="text-xs text-gray-500 dark:text-slate-400">
            مجموع فروش کل
          </span>
          <div className="text-xl font-extrabold text-emerald-600 dark:text-emerald-400 mt-1.5">
            {totalRevenue.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-gray-400 dark:text-slate-400">
              تومان
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <span className="text-xs text-gray-500 dark:text-slate-400">
            کل سفارش‌ها
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <div className="text-2xl font-extrabold text-gray-800 dark:text-white">
              {orders.length.toLocaleString("fa-IR")}
            </div>
            {pendingOrdersCount > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300">
                {pendingOrdersCount.toLocaleString("fa-IR")} در انتظار
              </span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <span className="text-xs text-gray-500 dark:text-slate-400">
            محصولات فروشگاه
          </span>
          <div className="flex items-baseline justify-between mt-1.5">
            <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400">
              {products.length.toLocaleString("fa-IR")}
            </div>
            {lowStockCount > 0 && (
              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-600 dark:text-rose-300">
                {lowStockCount.toLocaleString("fa-IR")} کم‌موجود
              </span>
            )}
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <span className="text-xs text-gray-500 dark:text-slate-400">
            اعضای ثبت‌نام‌شده
          </span>
          <div className="text-2xl font-extrabold text-purple-600 dark:text-purple-400 mt-1.5">
            {users.length.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-gray-400 dark:text-slate-400">
              کاربر
            </span>
          </div>
        </div>
      </div>

      {/* دسترسی سریع به بخش‌های مدیریت */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {[
          { href: "/admin/orders", title: "سفارش‌ها", desc: "بررسی و ارسال" },
          { href: "/admin/products", title: "محصولات", desc: "ویرایش و موجودی" },
          { href: "/admin/categories", title: "دسته‌بندی‌ها", desc: "گروه‌بندی کالا" },
          { href: "/admin/coupons", title: "کدهای تخفیف", desc: "جشنواره و کد هدیه" },
          { href: "/admin/slides", title: "اسلایدرها", desc: "اطلاعیه‌های صفحه اصلی" },
          { href: "/admin/settings", title: "تنظیمات", desc: "اطلاعات فروشگاه" },
        ].map((item) => (
          <Link
            key={item.href}
            href={item.href}
            className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 hover:border-blue-300 dark:hover:border-blue-700 shadow-xs transition group"
          >
            <div className="font-bold text-xs sm:text-sm text-gray-800 dark:text-white group-hover:text-blue-600 dark:group-hover:text-blue-400">
              {item.title}
            </div>
            <div className="text-[11px] text-gray-400 dark:text-slate-400 mt-1">
              {item.desc}
            </div>
          </Link>
        ))}
      </div>

      {/* جدول آخرین سفارش‌های ثبت‌شده */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
          <h2 className="font-bold text-base text-gray-800 dark:text-white">
            آخرین سفارش‌های مشتریان
          </h2>
          <Link
            href="/admin/orders"
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
          >
            مدیریت همه سفارش‌ها ←
          </Link>
        </div>

        {loading ? (
          <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
            در حال بارگذاری اطلاعات...
          </p>
        ) : orders.length === 0 ? (
          <p className="text-xs text-gray-500 dark:text-slate-400 py-8 text-center">
            هنوز سفارشی ثبت نشده است.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-start border-collapse">
              <thead>
                <tr className="border-b border-gray-200 dark:border-slate-800 bg-gray-50 dark:bg-slate-800/70 text-gray-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium rounded-tr-lg">شماره سفارش</th>
                  <th className="py-3 px-4 font-medium">مشتری / گیرنده</th>
                  <th className="py-3 px-4 font-medium">تاریخ</th>
                  <th className="py-3 px-4 font-medium">مبلغ کل</th>
                  <th className="py-3 px-4 font-medium rounded-tl-lg">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {orders.slice(0, 6).map((order) => {
                  const statusObj = STATUS_MAP[order.status] || {
                    label: order.status || "ثبت شده",
                    style:
                      "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
                  };

                  return (
                    <tr
                      key={order._id}
                      className="hover:bg-gray-50/80 dark:hover:bg-slate-800/50 transition"
                    >
                      <td className="py-3.5 px-4 font-mono font-bold text-gray-800 dark:text-white">
                        #{order._id?.slice(-6).toUpperCase()}
                      </td>
                      <td className="py-3.5 px-4 text-gray-700 dark:text-slate-200">
                        {order.shippingAddress?.fullName ||
                          order.user?.name ||
                          "کاربر"}
                      </td>
                      <td className="py-3.5 px-4 text-gray-500 dark:text-slate-400">
                        {order.createdAt
                          ? new Date(order.createdAt).toLocaleDateString("fa-IR")
                          : "—"}
                      </td>
                      <td className="py-3.5 px-4 font-extrabold text-gray-800 dark:text-slate-100">
                        {(order.totalAmount || 0).toLocaleString("fa-IR")} تومان
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-block px-2.5 py-1 rounded-full border font-medium ${statusObj.style}`}
                        >
                          {statusObj.label}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}