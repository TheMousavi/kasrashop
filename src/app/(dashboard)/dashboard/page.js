"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useSession } from "next-auth/react";
import { useWishlist } from "@/context/WishlistContext";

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

export default function UserDashboardPage() {
  const { data: session } = useSession();
  const { wishlistCount } = useWishlist() || { wishlistCount: 0 };
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/orders")
      .then(async (res) => {
        const text = await res.text();
        return text ? JSON.parse(text) : {};
      })
      .then((data) => {
        const list = Array.isArray(data.orders)
          ? data.orders
          : Array.isArray(data)
          ? data
          : [];
        setOrders(list);
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const activeOrdersCount = orders.filter((o) =>
    ["PENDING", "PROCESSING", "SHIPPED"].includes(o.status)
  ).length;

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* بنر خوش‌آمدگویی */}
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            سلام، {session?.user?.name || "کاربر گرامی"} 👋
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            از طریق این پنل می‌توانید وضعیت سفارش‌ها، آدرس‌های ارسال و کالاهای مورد علاقه خود را مدیریت کنید.
          </p>
        </div>

        <Link
          href="/products"
          className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold transition shadow-xs"
        >
          مشاهده محصولات فروشگاه ←
        </Link>
      </div>

      {/* کارت‌های آمار سریع */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <span className="text-xs text-gray-500 dark:text-slate-400">
            کل سفارش‌های ثبت‌شده
          </span>
          <div className="text-2xl font-extrabold text-gray-800 dark:text-white mt-1.5">
            {orders.length.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-gray-400 dark:text-slate-400">
              سفارش
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <span className="text-xs text-gray-500 dark:text-slate-400">
            سفارش‌های جاری
          </span>
          <div className="text-2xl font-extrabold text-blue-600 dark:text-blue-400 mt-1.5">
            {activeOrdersCount.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-gray-400 dark:text-slate-400">
              سفارش
            </span>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs transition-colors">
          <span className="text-xs text-gray-500 dark:text-slate-400">
            کالاهای علاقه‌مندی
          </span>
          <div className="text-2xl font-extrabold text-rose-600 dark:text-rose-400 mt-1.5">
            {wishlistCount.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-gray-400 dark:text-slate-400">
              کالا
            </span>
          </div>
        </div>
      </div>

      {/* مشخصات حساب کاربری */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
          <h2 className="font-bold text-base text-gray-800 dark:text-white">
            اطلاعات حساب کاربری
          </h2>
          <span className="text-[11px] px-2.5 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 font-medium">
            حساب فعال
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs sm:text-sm">
          <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-800">
            <span className="block text-[11px] text-gray-400 dark:text-slate-400">
              نام و نام خانوادگی
            </span>
            <span className="font-bold text-gray-800 dark:text-white mt-1 block">
              {session?.user?.name || "—"}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-800">
            <span className="block text-[11px] text-gray-400 dark:text-slate-400">
              نشانی ایمیل
            </span>
            <span className="font-mono font-bold text-gray-800 dark:text-white mt-1 block">
              {session?.user?.email || "—"}
            </span>
          </div>

          <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-800">
            <span className="block text-[11px] text-gray-400 dark:text-slate-400">
              سطح دسترسی
            </span>
            <span className="font-bold text-gray-800 dark:text-white mt-1 block">
              {session?.user?.role === "ADMIN" ? "مدیر فروشگاه" : "مشتری فروشگاه"}
            </span>
          </div>
        </div>
      </div>

      {/* آخرین سفارش‌ها */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
        <div className="flex items-center justify-between border-b border-gray-100 dark:border-slate-800 pb-3">
          <h2 className="font-bold text-base text-gray-800 dark:text-white">
            آخرین سفارش‌های شما
          </h2>
          <Link
            href="/dashboard/orders"
            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
          >
            مشاهده همه سفارش‌ها ←
          </Link>
        </div>

        {loading ? (
          <p className="text-xs text-gray-500 dark:text-slate-400 py-6 text-center">
            در حال بارگذاری اطلاعات...
          </p>
        ) : orders.length === 0 ? (
          <div className="py-8 text-center space-y-2">
            <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
              هنوز سفارشی ثبت نکرده‌اید.
            </p>
            <Link
              href="/products"
              className="inline-block text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              شروع خرید از فروشگاه ←
            </Link>
          </div>
        ) : (
          <div className="space-y-3">
            {orders.slice(0, 3).map((order) => {
              const statusObj = STATUS_MAP[order.status] || {
                label: order.status || "ثبت شده",
                style:
                  "bg-gray-100 text-gray-700 border-gray-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700",
              };

              return (
                <div
                  key={order._id}
                  className="p-4 rounded-xl bg-gray-50/80 dark:bg-slate-800/60 border border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 text-xs"
                >
                  <div className="space-y-1">
                    <div className="font-bold text-gray-800 dark:text-white">
                      سفارش #{order._id?.slice(-6).toUpperCase()}
                    </div>
                    <div className="text-gray-400 dark:text-slate-400">
                      {order.createdAt
                        ? new Date(order.createdAt).toLocaleDateString("fa-IR")
                        : "—"}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-extrabold text-gray-800 dark:text-slate-100">
                      {(order.totalAmount || 0).toLocaleString("fa-IR")} تومان
                    </span>
                    <span
                      className={`px-2.5 py-1 rounded-full border font-medium ${statusObj.style}`}
                    >
                      {statusObj.label}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}