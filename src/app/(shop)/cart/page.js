"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { useCart } from "@/context/CartContext";

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `خطای سرور (کد: ${res.status})` };
  }
}

export default function CartPage() {
  const router = useRouter();
  const { data: session, status } = useSession();
  const cartContext = useCart() || {};

  const cartItems = Array.isArray(cartContext.cartItems)
    ? cartContext.cartItems
    : Array.isArray(cartContext.cart)
    ? cartContext.cart
    : [];

  const [couponCode, setCouponCode] = useState("");
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponLoading, setCouponLoading] = useState(false);
  const [couponMessage, setCouponMessage] = useState({ type: "", text: "" });

  const [savedAddresses, setSavedAddresses] = useState([]);
  const [shippingInfo, setShippingInfo] = useState({
    fullName: "",
    phone: "",
    province: "",
    city: "",
    address: "",
    postalCode: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [orderError, setOrderError] = useState("");

  // هدایت خودکار کاربر لاگین‌نشده به صفحه ورود
  useEffect(() => {
    if (status === "unauthenticated") {
      if (typeof cartContext.clearCart === "function") {
        cartContext.clearCart();
      }
      router.replace("/login?callbackUrl=/cart");
    }
  }, [status, router]);

  useEffect(() => {
    if (status !== "authenticated") return;

    if (session?.user?.name && !shippingInfo.fullName) {
      setShippingInfo((prev) => ({ ...prev, fullName: session.user.name }));
    }

    fetch("/api/user/addresses")
      .then((res) => parseSafeJson(res))
      .then((data) => {
        if (Array.isArray(data.addresses) && data.addresses.length > 0) {
          setSavedAddresses(data.addresses);
          const defaultAddr =
            data.addresses.find((a) => a.isDefault) || data.addresses[0];
          setShippingInfo({
            fullName: defaultAddr.fullName || session?.user?.name || "",
            phone: defaultAddr.phone || "",
            province: defaultAddr.province || "",
            city: defaultAddr.city || "",
            address: defaultAddr.address || "",
            postalCode: defaultAddr.postalCode || "",
          });
        }
      })
      .catch(() => {});
  }, [status, session]);

  if (status === "loading" || status === "unauthenticated") {
    return (
      <div
        dir="rtl"
        className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-12 text-center text-sm text-gray-500 dark:text-slate-400"
      >
        {status === "loading"
          ? "در حال بررسی حساب کاربری..."
          : "در حال انتقال به صفحه ورود..."}
      </div>
    );
  }

  const handleRemove = (item) => {
    const id = item._id || item.productId || item.id;
    if (typeof cartContext.removeFromCart === "function") {
      cartContext.removeFromCart(id);
    }
  };

  const handleChangeQuantity = (item, delta) => {
    const id = item._id || item.productId || item.id;
    const currentQty = item.quantity || 1;
    const nextQty = currentQty + delta;

    if (nextQty <= 0) {
      handleRemove(item);
      return;
    }

    if (typeof item.stock === "number" && nextQty > item.stock) {
      return;
    }

    if (typeof cartContext.updateQuantity === "function") {
      cartContext.updateQuantity(id, nextQty);
    }
  };

  const subtotal = cartItems.reduce((sum, item) => {
    const unitPrice =
      item.discountPrice > 0 && item.discountPrice < item.price
        ? item.discountPrice
        : item.price;
    return sum + unitPrice * (item.quantity || 1);
  }, 0);

  const discountAmount = appliedCoupon
    ? appliedCoupon.discountType === "PERCENTAGE"
      ? Math.min(
          Math.round((subtotal * appliedCoupon.discountValue) / 100),
          appliedCoupon.maxDiscount || Infinity
        )
      : Math.min(appliedCoupon.discountValue || 0, subtotal)
    : 0;

  const finalTotal = Math.max(0, subtotal - discountAmount);

  const handleApplyCoupon = async (e) => {
    e.preventDefault();
    if (!couponCode.trim()) return;

    setCouponLoading(true);
    setCouponMessage({ type: "", text: "" });

    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: couponCode.trim(), totalAmount: subtotal }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setAppliedCoupon(null);
        setCouponMessage({
          type: "error",
          text: data.message || "کد تخفیف معتبر نیست.",
        });
      } else {
        setAppliedCoupon(data.coupon || data);
        setCouponMessage({
          type: "success",
          text: data.message || "کد تخفیف با موفقیت اعمال شد.",
        });
      }
    } catch {
      setCouponMessage({
        type: "error",
        text: "خطا در بررسی کد تخفیف.",
      });
    } finally {
      setCouponLoading(false);
    }
  };

  const handleSelectSavedAddress = (addr) => {
    setShippingInfo({
      fullName: addr.fullName || "",
      phone: addr.phone || "",
      province: addr.province || "",
      city: addr.city || "",
      address: addr.address || "",
      postalCode: addr.postalCode || "",
    });
  };

  const handleSubmitOrder = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setOrderError("");

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cartItems.map((item) => {
            const id = item._id || item.productId || item.id;
            const unitPrice =
              item.discountPrice > 0 && item.discountPrice < item.price
                ? item.discountPrice
                : item.price;
            return {
              product: id,
              productId: id,
              title: item.title,
              price: unitPrice,
              quantity: item.quantity || 1,
            };
          }),
          shippingAddress: shippingInfo,
          couponCode: appliedCoupon?.code || "",
        }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setOrderError(data.message || "خطا در ثبت سفارش.");
        return;
      }

      if (typeof cartContext.clearCart === "function") {
        cartContext.clearCart();
      }
      router.push("/dashboard/orders");
    } catch {
      setOrderError("خطا در برقراری ارتباط با سرور.");
    } finally {
      setSubmitting(false);
    }
  };

  if (cartItems.length === 0) {
    return (
      <div
        dir="rtl"
        className="w-full bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 p-12 text-center space-y-4 transition-colors"
      >
        <div className="w-16 h-16 mx-auto rounded-2xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center">
          <svg
            className="w-8 h-8"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={1.8}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z"
            />
          </svg>
        </div>
        <h1 className="text-lg font-extrabold text-gray-800 dark:text-white">
          سبد خرید شما در حال حاضر خالی است
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
          می‌توانید از بخش محصولات، کالاهای مورد نظر خود را بررسی و به سبد خرید اضافه کنید.
        </p>
        <div className="pt-2">
          <Link
            href="/products"
            className="inline-block px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold transition"
          >
            مشاهده محصولات فروشگاه ←
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs flex flex-wrap items-center justify-between gap-4 transition-colors">
        <div>
          <h1 className="text-xl font-extrabold text-gray-800 dark:text-white">
            سبد خرید و تکمیل سفارش
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            تعداد اقلام انتخاب‌شده:{" "}
            {cartItems
              .reduce((sum, i) => sum + (i.quantity || 1), 0)
              .toLocaleString("fa-IR")}{" "}
            کالا
          </p>
        </div>

        {typeof cartContext.clearCart === "function" && (
          <button
            type="button"
            onClick={() => cartContext.clearCart()}
            className="px-3.5 py-2 rounded-xl bg-red-50 hover:bg-red-100 dark:bg-red-950/40 dark:hover:bg-red-950/70 text-red-600 dark:text-red-400 text-xs font-bold transition cursor-pointer"
          >
            خالی کردن سبد خرید
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8 space-y-6">
          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
            <h2 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
              اقلام سبد خرید
            </h2>

            <div className="divide-y divide-gray-100 dark:divide-slate-800">
              {cartItems.map((item) => {
                const id = item._id || item.productId || item.id;
                const imageSrc = item.image || item.images?.[0] || "";
                const hasDiscount =
                  item.discountPrice > 0 && item.discountPrice < item.price;
                const unitPrice = hasDiscount ? item.discountPrice : item.price;
                const currentQty = item.quantity || 1;
                const maxStock =
                  typeof item.stock === "number" ? item.stock : Infinity;
                const isMaxStock = currentQty >= maxStock;

                return (
                  <div
                    key={id}
                    className="py-4 first:pt-0 last:pb-0 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-20 h-20 rounded-2xl bg-gray-100 dark:bg-slate-800 border border-gray-200/70 dark:border-slate-700 overflow-hidden shrink-0 flex items-center justify-center">
                        {imageSrc ? (
                          <img
                            src={imageSrc}
                            alt={item.title}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          <span className="text-[11px] text-gray-400 dark:text-slate-500">
                            بدون تصویر
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        <Link
                          href={`/products/${encodeURIComponent(item.slug || id)}`}
                          className="font-bold text-sm text-gray-800 dark:text-white hover:text-blue-600 dark:hover:text-blue-400 transition line-clamp-2"
                        >
                          {item.title}
                        </Link>
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-extrabold text-gray-900 dark:text-slate-100">
                            {unitPrice.toLocaleString("fa-IR")} تومان
                          </span>
                          {hasDiscount && (
                            <span className="text-gray-400 dark:text-slate-500 line-through">
                              {item.price.toLocaleString("fa-IR")}
                            </span>
                          )}
                          {typeof item.stock === "number" && (
                            <span className="text-[11px] text-gray-400 dark:text-slate-400">
                              (موجودی: {item.stock.toLocaleString("fa-IR")} عدد)
                            </span>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:justify-end gap-4">
                      <div className="flex items-center rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 overflow-hidden">
                        <button
                          type="button"
                          disabled={isMaxStock}
                          onClick={() => handleChangeQuantity(item, 1)}
                          className="w-8 h-8 flex items-center justify-center text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 disabled:opacity-40 font-bold cursor-pointer"
                        >
                          +
                        </button>
                        <span className="w-9 text-center text-xs font-extrabold text-gray-800 dark:text-white">
                          {currentQty.toLocaleString("fa-IR")}
                        </span>
                        <button
                          type="button"
                          onClick={() => handleChangeQuantity(item, -1)}
                          className="w-8 h-8 flex items-center justify-center text-gray-700 dark:text-slate-200 hover:bg-gray-200 dark:hover:bg-slate-700 font-bold cursor-pointer"
                        >
                          −
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleRemove(item)}
                        className="text-xs font-medium text-red-600 dark:text-red-400 hover:underline cursor-pointer"
                      >
                        حذف
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <form
            id="checkout-form"
            onSubmit={handleSubmitOrder}
            className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-5 transition-colors"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 dark:border-slate-800 pb-3">
              <h2 className="font-bold text-base text-gray-800 dark:text-white">
                مشخصات تحویل‌گیرنده و آدرس ارسال
              </h2>
              {savedAddresses.length > 0 && (
                <div className="flex flex-wrap gap-1.5">
                  {savedAddresses.map((addr) => (
                    <button
                      key={addr._id}
                      type="button"
                      onClick={() => handleSelectSavedAddress(addr)}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-[11px] font-bold hover:bg-blue-100 dark:hover:bg-blue-950 transition cursor-pointer"
                    >
                      {addr.title || addr.city}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {orderError && (
              <div className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 text-red-600 dark:text-red-300 text-xs">
                {orderError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  نام و نام خانوادگی تحویل‌گیرنده
                </label>
                <input
                  type="text"
                  required
                  value={shippingInfo.fullName}
                  onChange={(e) =>
                    setShippingInfo({ ...shippingInfo, fullName: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  شماره موبایل
                </label>
                <input
                  type="tel"
                  required
                  dir="ltr"
                  value={shippingInfo.phone}
                  onChange={(e) =>
                    setShippingInfo({ ...shippingInfo, phone: e.target.value })
                  }
                  placeholder="09123456789"
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  استان
                </label>
                <input
                  type="text"
                  required
                  value={shippingInfo.province}
                  onChange={(e) =>
                    setShippingInfo({ ...shippingInfo, province: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  شهر
                </label>
                <input
                  type="text"
                  required
                  value={shippingInfo.city}
                  onChange={(e) =>
                    setShippingInfo({ ...shippingInfo, city: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  نشانی کامل پستی
                </label>
                <textarea
                  rows={2}
                  required
                  value={shippingInfo.address}
                  onChange={(e) =>
                    setShippingInfo({ ...shippingInfo, address: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-gray-700 dark:text-slate-300 mb-1">
                  کد پستی ۱۰ رقمی
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={shippingInfo.postalCode}
                  onChange={(e) =>
                    setShippingInfo({
                      ...shippingInfo,
                      postalCode: e.target.value,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </form>
        </div>

        <div className="lg:col-span-4 space-y-5 sticky top-20">
          <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-3 transition-colors">
            <h3 className="font-bold text-sm text-gray-800 dark:text-white">
              کد تخفیف دارید؟
            </h3>
            <form onSubmit={handleApplyCoupon} className="flex gap-2">
              <input
                type="text"
                dir="ltr"
                value={couponCode}
                onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
                placeholder="OFF20"
                className="flex-1 px-3.5 py-2 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-xs text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                type="submit"
                disabled={couponLoading}
                className="px-4 py-2 rounded-xl bg-slate-900 dark:bg-blue-600 text-white text-xs font-bold hover:opacity-90 transition cursor-pointer shrink-0"
              >
                {couponLoading ? "..." : "اعمال کد"}
              </button>
            </form>
            {couponMessage.text && (
              <p
                className={`text-xs ${
                  couponMessage.type === "success"
                    ? "text-emerald-600 dark:text-emerald-400"
                    : "text-red-600 dark:text-red-400"
                }`}
              >
                {couponMessage.text}
              </p>
            )}
          </div>

          <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4 transition-colors">
            <h3 className="font-bold text-base text-gray-800 dark:text-white border-b border-gray-100 dark:border-slate-800 pb-3">
              خلاصه صورت‌حساب
            </h3>

            <div className="space-y-2.5 text-xs sm:text-sm">
              <div className="flex items-center justify-between text-gray-600 dark:text-slate-300">
                <span>جمع کل کالاها</span>
                <span>{subtotal.toLocaleString("fa-IR")} تومان</span>
              </div>

              {discountAmount > 0 && (
                <div className="flex items-center justify-between text-emerald-600 dark:text-emerald-400 font-medium">
                  <span>تخفیف اعمال‌شده</span>
                  <span>− {discountAmount.toLocaleString("fa-IR")} تومان</span>
                </div>
              )}

              <div className="flex items-center justify-between text-gray-600 dark:text-slate-300">
                <span>هزینه ارسال</span>
                <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                  رایگان
                </span>
              </div>
            </div>

            <div className="pt-3 border-t border-gray-100 dark:border-slate-800 flex items-center justify-between">
              <span className="font-bold text-sm text-gray-800 dark:text-white">
                مبلغ قابل پرداخت
              </span>
              <span className="font-extrabold text-lg text-blue-600 dark:text-blue-400">
                {finalTotal.toLocaleString("fa-IR")} تومان
              </span>
            </div>

            <button
              type="submit"
              form="checkout-form"
              disabled={submitting}
              className="w-full py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold text-sm transition cursor-pointer shadow-sm"
            >
              {submitting ? "در حال ثبت سفارش..." : "تایید و ثبت نهایی سفارش"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}