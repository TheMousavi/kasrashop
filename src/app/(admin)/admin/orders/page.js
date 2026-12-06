"use client";

import { useState, useEffect } from "react";

const STATUS_OPTIONS = [
  { key: "PENDING", label: "در انتظار بررسی" },
  { key: "PROCESSING", label: "در حال پردازش" },
  { key: "SHIPPED", label: "ارسال شده" },
  { key: "DELIVERED", label: "تحویل داده شده" },
  { key: "CANCELLED", label: "لغو شده" },
];

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `خطای سرور (کد: ${res.status})` };
  }
}

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);
  const [filterStatus, setFilterStatus] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

  const fetchOrders = async () => {
    try {
      const res = await fetch("/api/orders");
      const data = await parseSafeJson(res);
      setOrders(
        Array.isArray(data.orders)
          ? data.orders
          : Array.isArray(data)
          ? data
          : []
      );
    } catch {
      setMessage({ type: "error", text: "خطا در دریافت لیست سفارش‌ها." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
  }, []);

  const handleStatusChange = async (orderId, nextStatus) => {
    setUpdatingId(orderId);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: nextStatus }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در تغییر وضعیت سفارش.",
        });
      } else {
        setMessage({
          type: "success",
          text: data.message || "وضعیت سفارش به‌روزرسانی شد.",
        });
        setOrders((prev) =>
          prev.map((o) =>
            o._id === orderId ? { ...o, status: nextStatus } : o
          )
        );
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setUpdatingId(null);
    }
  };

  const filteredOrders = orders.filter((order) => {
    if (filterStatus !== "ALL" && order.status !== filterStatus) return false;
    const q = searchQuery.toLowerCase().trim();
    if (!q) return true;
    return (
      order._id?.toLowerCase().includes(q) ||
      order.shippingAddress?.fullName?.toLowerCase().includes(q) ||
      order.shippingAddress?.phone?.includes(q)
    );
  });

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="w-full bg-white dark:bg-slate-900 p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            مدیریت سفارش‌های مشتریان
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400 mt-1">
            مشاهده جزئیات فاکتور، نشانی گیرنده و تغییر مرحله ارسال سفارش‌ها
          </p>
        </div>
        <span className="text-xs font-bold px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-700 dark:text-blue-300">
          {orders.length.toLocaleString("fa-IR")} سفارش
        </span>
      </div>

      {message.text && (
        <div
          className={`p-4 rounded-xl text-xs sm:text-sm border ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-700 dark:bg-emerald-950/50 dark:border-emerald-800 dark:text-emerald-300"
              : "bg-red-50 border-red-200 text-red-600 dark:bg-red-950/50 dark:border-red-800 dark:text-red-300"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* نوار فیلتر و جستجو */}
      <div className="bg-white dark:bg-slate-900 p-4 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-4 transition-colors">
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setFilterStatus("ALL")}
            className={`px-3.5 py-2 rounded-xl font-medium transition cursor-pointer ${
              filterStatus === "ALL"
                ? "bg-blue-600 text-white font-bold"
                : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300"
            }`}
          >
            همه ({orders.length.toLocaleString("fa-IR")})
          </button>
          {STATUS_OPTIONS.map((st) => (
            <button
              key={st.key}
              type="button"
              onClick={() => setFilterStatus(st.key)}
              className={`px-3.5 py-2 rounded-xl font-medium transition cursor-pointer ${
                filterStatus === st.key
                  ? "bg-blue-600 text-white font-bold"
                  : "bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-slate-300"
              }`}
            >
              {st.label}
            </button>
          ))}
        </div>

        <input
          type="text"
          placeholder="جستجو با کد سفارش، نام یا موبایل..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full lg:w-72 px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
        />
      </div>

      {/* کارت‌های سفارش */}
      {loading ? (
        <div className="bg-white dark:bg-slate-900 p-8 rounded-2xl border border-gray-100 dark:border-slate-800 text-center text-xs text-gray-500 dark:text-slate-400">
          در حال بارگذاری سفارش‌ها...
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-10 rounded-2xl border border-gray-100 dark:border-slate-800 text-center text-xs text-gray-500 dark:text-slate-400">
          سفارشی مطابق با فیلتر انتخاب‌شده یافت نشد.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredOrders.map((order) => (
            <div
              key={order._id}
              className="bg-white dark:bg-slate-900 p-5 sm:p-6 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors"
            >
              <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gray-100 dark:border-slate-800 pb-3.5">
                <div className="flex flex-wrap items-center gap-4 text-xs">
                  <span className="font-mono font-extrabold text-sm text-gray-800 dark:text-white">
                    #{order._id?.slice(-6).toUpperCase()}
                  </span>
                  <span className="text-gray-500 dark:text-slate-400">
                    {order.createdAt
                      ? new Date(order.createdAt).toLocaleDateString("fa-IR")
                      : "—"}
                  </span>
                  <span className="font-bold text-gray-700 dark:text-slate-200">
                    گیرنده: {order.shippingAddress?.fullName || "—"} (
                    <span className="font-mono">
                      {order.shippingAddress?.phone || "—"}
                    </span>
                    )
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <span className="text-xs text-gray-500 dark:text-slate-400">
                    وضعیت:
                  </span>
                  <select
                    value={order.status}
                    disabled={updatingId === order._id}
                    onChange={(e) =>
                      handleStatusChange(order._id, e.target.value)
                    }
                    className="px-3 py-1.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs font-bold focus:outline-none focus:ring-2 focus:ring-blue-500 cursor-pointer"
                  >
                    {STATUS_OPTIONS.map((st) => (
                      <option key={st.key} value={st.key}>
                        {st.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="divide-y divide-gray-100 dark:divide-slate-800 text-xs">
                {(order.items || []).map((item, idx) => (
                  <div
                    key={idx}
                    className="py-2 first:pt-0 last:pb-0 flex items-center justify-between"
                  >
                    <span className="text-gray-800 dark:text-slate-100">
                      <strong className="text-blue-600 dark:text-blue-400">
                        {(item.quantity || 1).toLocaleString("fa-IR")}×
                      </strong>{" "}
                      {item.title || item.product?.title}
                    </span>
                    <span className="font-bold text-gray-700 dark:text-slate-300">
                      {(
                        (item.price || 0) * (item.quantity || 1)
                      ).toLocaleString("fa-IR")}{" "}
                      تومان
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="text-gray-500 dark:text-slate-400">
                  نشانی: {order.shippingAddress?.province}،{" "}
                  {order.shippingAddress?.city} -{" "}
                  {order.shippingAddress?.address ||
                    order.shippingAddress?.fullAddress}{" "}
                  (کد پستی: {order.shippingAddress?.postalCode})
                </span>
                <span className="font-extrabold text-sm text-emerald-600 dark:text-emerald-400">
                  مبلغ کل: {(order.totalAmount || 0).toLocaleString("fa-IR")}{" "}
                  تومان
                </span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}