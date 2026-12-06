"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

const ORDER_STEPS = [
  { key: "PENDING", label: "ثبت سفارش", icon: "📝" },
  { key: "PROCESSING", label: "تایید و پردازش", icon: "⚙️" },
  { key: "SHIPPED", label: "تحویل به پست", icon: "🚚" },
  { key: "DELIVERED", label: "تحویل به مشتری", icon: "✅" },
];

function getStepIndex(status) {
  const normalized = String(status || "PENDING").toUpperCase();
  if (normalized === "DELIVERED" || normalized === "COMPLETED") return 3;
  if (normalized === "SHIPPED" || normalized === "SENT") return 2;
  if (normalized === "PROCESSING" || normalized === "PAID" || normalized === "CONFIRMED") return 1;
  return 0;
}

export default function UserOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [buyerProfile, setBuyerProfile] = useState({
    fullName: "",
    nationalCode: "",
    postalCode: "",
    phone: "",
    email: "",
  });
  const [sellerName, setSellerName] = useState("KasraShop");
  const [loading, setLoading] = useState(true);
  const [invoiceOrder, setInvoiceOrder] = useState(null);

  useEffect(() => {
    fetch("/api/user/orders", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        setOrders(Array.isArray(data.orders) ? data.orders : []);
        if (data.buyerProfile) setBuyerProfile(data.buyerProfile);
        if (data.sellerName) setSellerName(data.sellerName);
      })
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-gray-100 dark:border-slate-800 text-center text-sm text-gray-500">
        در حال بارگذاری سفارش‌های شما...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* استایل اختصاصی چاپ فقط برای فاکتور رسمی */}
      <style jsx global>{`
        @media print {
          body * {
            visibility: hidden;
          }
          #official-invoice-print,
          #official-invoice-print * {
            visibility: visible;
          }
          #official-invoice-print {
            position: fixed;
            inset: 0;
            width: 100%;
            background: white !important;
            color: black !important;
            padding: 20px !important;
            z-index: 99999;
          }
          .no-print {
            display: none !important;
          }
        }
      `}</style>

      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-white">
            سفارش‌های من و پیگیری مرسولات
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            مشاهده وضعیت لحظه‌ای پردازش، ارسال سفارش‌ها و دریافت فاکتور رسمی
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-extrabold">
          {orders.length.toLocaleString("fa-IR")} سفارش
        </span>
      </div>

      {orders.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-gray-100 dark:border-slate-800 text-center space-y-3">
          <div className="text-3xl">📦</div>
          <h2 className="font-extrabold text-base text-gray-800 dark:text-white">
            هنوز سفارشی ثبت نکرده‌اید
          </h2>
          <Link
            href="/products"
            className="inline-block px-5 py-2.5 rounded-xl bg-blue-600 text-white text-xs font-bold"
          >
            مشاهده محصولات فروشگاه ←
          </Link>
        </div>
      ) : (
        <div className="space-y-5">
          {orders.map((order) => {
            const isCancelled = String(order.status).toUpperCase() === "CANCELLED";
            const currentStep = getStepIndex(order.status);
            const items = Array.isArray(order.items) ? order.items : [];
            const orderCode =
              order.orderNumber || String(order._id).slice(-8).toUpperCase();

            return (
              <div
                key={order._id}
                className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-5"
              >
                {/* سربرگ سفارش و دکمه فاکتور */}
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 dark:border-slate-800 pb-4">
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    <div>
                      <span className="text-gray-400 ml-1">شماره سفارش:</span>
                      <span className="font-mono font-extrabold text-gray-800 dark:text-white">
                        #{orderCode}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 ml-1">تاریخ ثبت:</span>
                      <span className="font-bold text-gray-700 dark:text-slate-300">
                        {new Date(order.createdAt).toLocaleDateString("fa-IR")}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-400 ml-1">مبلغ کل:</span>
                      <span className="font-black text-blue-600 dark:text-blue-400">
                        {(order.totalPrice || order.totalAmount || 0).toLocaleString("fa-IR")}{" "}
                        تومان
                      </span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setInvoiceOrder(order)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-gray-100 hover:bg-blue-600 text-gray-800 hover:text-white dark:bg-slate-800 dark:hover:bg-blue-600 dark:text-slate-200 text-xs font-extrabold transition cursor-pointer"
                  >
                    <span>🧾</span>
                    <span>مشاهده و چاپ فاکتور رسمی</span>
                  </button>
                </div>

                {/* نوار پیگیری گرافیکی وضعیت سفارش */}
                {isCancelled ? (
                  <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300 text-xs font-bold">
                    این سفارش لغو شده است. در صورت پرداخت آنلاین، مبلغ به کیف پول شما بازگردانده می‌شود.
                  </div>
                ) : (
                  <div className="py-2">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 relative">
                      {ORDER_STEPS.map((step, idx) => {
                        const isDone = idx <= currentStep;
                        const isCurrent = idx === currentStep;
                        return (
                          <div
                            key={step.key}
                            className={`p-3.5 rounded-2xl border flex items-center gap-3 transition ${
                              isDone
                                ? "bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800"
                                : "bg-gray-50 dark:bg-slate-800/50 border-gray-100 dark:border-slate-800 opacity-60"
                            }`}
                          >
                            <div
                              className={`w-9 h-9 rounded-xl flex items-center justify-center text-base shrink-0 ${
                                isDone
                                  ? "bg-emerald-600 text-white"
                                  : "bg-gray-200 dark:bg-slate-700 text-gray-500"
                              }`}
                            >
                              {step.icon}
                            </div>
                            <div className="min-w-0">
                              <div
                                className={`text-xs font-extrabold truncate ${
                                  isDone
                                    ? "text-emerald-800 dark:text-emerald-300"
                                    : "text-gray-500 dark:text-slate-400"
                                }`}
                              >
                                {step.label}
                              </div>
                              {isCurrent && (
                                <div className="text-[10px] font-bold text-blue-600 dark:text-blue-400 mt-0.5">
                                  وضعیت فعلی
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* لیست کالاهای سفارش */}
                <div className="flex flex-wrap gap-3 pt-1">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className="flex items-center gap-2.5 px-3 py-2 rounded-2xl bg-gray-50 dark:bg-slate-800/70 border border-gray-100 dark:border-slate-800 text-xs"
                    >
                      {item.image && (
                        <img
                          src={item.image}
                          alt={item.title}
                          className="w-10 h-10 rounded-lg object-cover"
                        />
                      )}
                      <div>
                        <div className="font-bold text-gray-800 dark:text-slate-100">
                          {item.title}
                        </div>
                        <div className="text-[11px] text-gray-500 dark:text-slate-400">
                          تعداد: {(item.quantity || 1).toLocaleString("fa-IR")} عدد
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* پنجره فاکتور رسمی فروش */}
      {invoiceOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div
            id="official-invoice-print"
            className="w-full max-w-3xl bg-white text-gray-900 rounded-3xl shadow-2xl p-6 sm:p-8 space-y-6 my-8"
          >
            {/* دکمه‌های بالای فاکتور (هنگام پرینت مخفی می‌شوند) */}
            <div className="no-print flex items-center justify-between border-b border-gray-200 pb-4">
              <span className="font-extrabold text-sm text-gray-700">
                پیش‌نمایش فاکتور رسمی فروش
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-extrabold cursor-pointer"
                >
                  🖨️ چاپ / ذخیره PDF فاکتور
                </button>
                <button
                  type="button"
                  onClick={() => setInvoiceOrder(null)}
                  className="px-3.5 py-2 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 text-xs font-bold cursor-pointer"
                >
                  بستن ✕
                </button>
              </div>
            </div>

            {/* سربرگ رسمی فاکتور */}
            <div className="border-2 border-gray-800 rounded-2xl p-4 flex flex-wrap items-center justify-between gap-4">
              <div>
                <h2 className="text-lg font-black text-gray-900">
                  صورتحساب رسمی فروش کالا و خدمات
                </h2>
                <p className="text-xs text-gray-600 mt-1">
                  فروشنده: <strong className="text-gray-900">{sellerName}</strong>
                </p>
              </div>
              <div className="text-xs space-y-1 text-left">
                <div>
                  شماره فاکتور:{" "}
                  <strong className="font-mono">
                    {invoiceOrder.orderNumber ||
                      String(invoiceOrder._id).slice(-8).toUpperCase()}
                  </strong>
                </div>
                <div>
                  تاریخ صدور:{" "}
                  <strong>
                    {new Date(invoiceOrder.createdAt).toLocaleDateString("fa-IR")}
                  </strong>
                </div>
              </div>
            </div>

            {/* مشخصات خریدار (با کد ملی و کد پستی احراز هویت شده) */}
            <div className="border border-gray-300 rounded-2xl p-4 space-y-2 text-xs">
              <div className="font-extrabold text-gray-800 border-b border-gray-200 pb-1.5">
                مشخصات خریدار
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                <div>
                  <span className="text-gray-500">نام و نام خانوادگی: </span>
                  <strong>
                    {invoiceOrder.shippingAddress?.fullName || buyerProfile.fullName}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500">کد ملی: </span>
                  <strong className="font-mono">
                    {invoiceOrder.nationalCode || buyerProfile.nationalCode}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500">کد پستی: </span>
                  <strong className="font-mono">
                    {invoiceOrder.shippingAddress?.postalCode || buyerProfile.postalCode}
                  </strong>
                </div>
                <div>
                  <span className="text-gray-500">شماره تماس: </span>
                  <strong className="font-mono">
                    {invoiceOrder.shippingAddress?.phone || buyerProfile.phone || "-"}
                  </strong>
                </div>
                <div className="sm:col-span-2">
                  <span className="text-gray-500">نشانی تحویل: </span>
                  <strong>
                    {invoiceOrder.shippingAddress?.address ||
                      invoiceOrder.address ||
                      "تحویل طبق آدرس ثبت‌شده در حساب کاربری"}
                  </strong>
                </div>
              </div>
            </div>

            {/* جدول اقلام فاکتور */}
            <div className="border border-gray-300 rounded-2xl overflow-hidden">
              <table className="w-full text-xs text-start border-collapse">
                <thead className="bg-gray-100 border-b border-gray-300">
                  <tr>
                    <th className="p-2.5 border-l border-gray-300">ردیف</th>
                    <th className="p-2.5 border-l border-gray-300">شرح کالا</th>
                    <th className="p-2.5 border-l border-gray-300">تعداد</th>
                    <th className="p-2.5 border-l border-gray-300">مبلغ واحد (تومان)</th>
                    <th className="p-2.5">مبلغ کل (تومان)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {(invoiceOrder.items || []).map((item, idx) => {
                    const unitPrice = Number(item.price || 0);
                    const qty = Number(item.quantity || 1);
                    return (
                      <tr key={idx}>
                        <td className="p-2.5 border-l border-gray-300 text-center">
                          {(idx + 1).toLocaleString("fa-IR")}
                        </td>
                        <td className="p-2.5 border-l border-gray-300 font-bold">
                          {item.title}
                        </td>
                        <td className="p-2.5 border-l border-gray-300 text-center">
                          {qty.toLocaleString("fa-IR")}
                        </td>
                        <td className="p-2.5 border-l border-gray-300">
                          {unitPrice.toLocaleString("fa-IR")}
                        </td>
                        <td className="p-2.5 font-bold">
                          {(unitPrice * qty).toLocaleString("fa-IR")}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* جمع کل فاکتور */}
            <div className="flex justify-end">
              <div className="w-full sm:w-72 border border-gray-300 rounded-2xl p-4 space-y-2 text-xs bg-gray-50">
                <div className="flex justify-between">
                  <span className="text-gray-600">تخفیف اعمال‌شده:</span>
                  <span className="font-bold text-emerald-700">
                    {(invoiceOrder.discountAmount || 0).toLocaleString("fa-IR")} تومان
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">هزینه ارسال:</span>
                  <span className="font-bold">
                    {(invoiceOrder.shippingCost || 0).toLocaleString("fa-IR")} تومان
                  </span>
                </div>
                <div className="border-t border-gray-300 pt-2 flex justify-between text-sm font-black">
                  <span>مبلغ نهایی فاکتور:</span>
                  <span>
                    {(invoiceOrder.totalPrice || invoiceOrder.totalAmount || 0).toLocaleString(
                      "fa-IR"
                    )}{" "}
                    تومان
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}