"use client";

import { useState, useEffect, useCallback } from "react";
import Link from "next/link";

const PRESET_AMOUNTS = [100000, 250000, 500000, 1000000];

export default function UserWalletPage() {
  const [balance, setBalance] = useState(0);
  const [bankInfo, setBankInfo] = useState({
    firstName: "",
    lastName: "",
    shebaNumber: "",
    cardNumber: "",
    verificationLevel: "BASIC",
  });
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);

  const [depositAmount, setDepositAmount] = useState("250000");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: "", text: "" });

  const loadWallet = useCallback(async () => {
    try {
      const res = await fetch("/api/user/wallet", { cache: "no-store" });
      const data = await res.json();
      if (res.ok) {
        setBalance(Number(data.balance || 0));
        if (data.bankInfo) setBankInfo(data.bankInfo);
        setTransactions(Array.isArray(data.transactions) ? data.transactions : []);
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWallet();
  }, [loadWallet]);

  const handleWalletAction = async (e, action, amountValue) => {
    e.preventDefault();
    setFeedback({ type: "", text: "" });
    setSubmitting(true);

    try {
      const res = await fetch("/api/user/wallet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          amount: Number(amountValue),
        }),
      });
      const data = await res.json();

      if (!res.ok) {
        setFeedback({ type: "error", text: data.message || "خطا در انجام عملیات" });
      } else {
        setFeedback({ type: "success", text: data.message });
        if (action === "WITHDRAW") setWithdrawAmount("");
        await loadWallet();
      }
    } finally {
      setSubmitting(false);
    }
  };

  const getTypeLabel = (type) => {
    switch (type) {
      case "DEPOSIT":
        return { text: "شارژ کیف پول", color: "text-emerald-600 dark:text-emerald-400", sign: "+" };
      case "REFUND":
        return { text: "بازگشت وجه سفارش", color: "text-emerald-600 dark:text-emerald-400", sign: "+" };
      case "CASHBACK":
        return { text: "پاداش خرید", color: "text-blue-600 dark:text-blue-400", sign: "+" };
      case "WITHDRAWAL":
        return { text: "تسویه به حساب بانکی", color: "text-amber-600 dark:text-amber-400", sign: "-" };
      default:
        return { text: "خرید از فروشگاه", color: "text-rose-600 dark:text-rose-400", sign: "-" };
    }
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-gray-100 dark:border-slate-800 text-center text-sm text-gray-500">
        در حال بارگذاری اطلاعات کیف پول...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* کارت موجودی کیف پول */}
      <div className="rounded-3xl bg-gradient-to-l from-blue-600 via-indigo-600 to-violet-700 p-6 sm:p-8 text-white shadow-lg flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1.5">
          <span className="inline-block px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
            کیف پول الکترونیک KasraShop
          </span>
          <div className="text-xs sm:text-sm text-blue-100 pt-1">
            موجودی قابل استفاده برای خرید یا تسویه بانکی:
          </div>
          <div className="text-2xl sm:text-4xl font-black tracking-tight">
            {balance.toLocaleString("fa-IR")}{" "}
            <span className="text-sm font-normal text-blue-100">تومان</span>
          </div>
        </div>

        <div className="bg-black/20 backdrop-blur-xs rounded-2xl p-4 text-xs space-y-1.5 min-w-60">
          <div className="text-blue-100">حساب بانکی متصل جهت تسویه:</div>
          {bankInfo.shebaNumber ? (
            <div className="font-mono font-bold text-emerald-300" dir="ltr">
              {bankInfo.shebaNumber}
            </div>
          ) : (
            <Link
              href="/dashboard/profile"
              className="inline-block font-bold text-amber-300 underline"
            >
              ثبت شماره شبا در بخش احراز هویت ←
            </Link>
          )}
        </div>
      </div>

      {feedback.text && (
        <div
          className={`p-4 rounded-2xl text-xs sm:text-sm font-bold border ${
            feedback.type === "error"
              ? "bg-rose-50 dark:bg-rose-950/50 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300"
              : "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {/* باکس‌های عملیات: افزایش موجودی و درخواست تسویه وجه */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* فرم افزایش موجودی */}
        <form
          onSubmit={(e) => handleWalletAction(e, "DEPOSIT", depositAmount)}
          className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4"
        >
          <h2 className="font-extrabold text-base text-gray-800 dark:text-white">
            افزایش موجودی کیف پول
          </h2>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PRESET_AMOUNTS.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setDepositAmount(String(amt))}
                className={`py-2 px-2 rounded-xl text-xs font-bold border transition cursor-pointer ${
                  Number(depositAmount) === amt
                    ? "bg-blue-600 text-white border-blue-600"
                    : "bg-gray-50 dark:bg-slate-800 border-gray-200 dark:border-slate-700 text-gray-700 dark:text-slate-200"
                }`}
              >
                {(amt / 1000).toLocaleString("fa-IR")} هزار
              </button>
            ))}
          </div>

          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">
              مبلغ دلخواه (تومان)
            </label>
            <input
              type="number"
              dir="ltr"
              min={10000}
              step={1000}
              required
              value={depositAmount}
              onChange={(e) => setDepositAmount(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold transition cursor-pointer"
          >
            شارژ آنی کیف پول
          </button>
        </form>

        {/* فرم درخواست تسویه به شماره شبا */}
        <form
          onSubmit={(e) => handleWalletAction(e, "WITHDRAW", withdrawAmount)}
          className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4"
        >
          <div className="flex items-center justify-between">
            <h2 className="font-extrabold text-base text-gray-800 dark:text-white">
              درخواست تسویه به شماره شبا
            </h2>
            {balance >= 50000 && (
              <button
                type="button"
                onClick={() => setWithdrawAmount(String(balance))}
                className="text-[11px] font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
              >
                برداشت کل موجودی
              </button>
            )}
          </div>

          <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
            مبالغ بازگشت وجه یا پاداش خرید به شماره شبای تاییدشده در پروفایل شما واریز می‌شود (حداقل ۵۰,۰۰۰ تومان).
          </p>

          <div>
            <label className="block text-xs font-bold text-gray-600 dark:text-slate-300 mb-1.5">
              مبلغ درخواست تسویه (تومان)
            </label>
            <input
              type="number"
              dir="ltr"
              min={50000}
              max={balance || undefined}
              step={1000}
              required
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              placeholder="مثال: 150000"
              className="w-full px-4 py-2.5 rounded-xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white text-sm text-left font-mono focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
          </div>

          <button
            type="submit"
            disabled={submitting || !bankInfo.shebaNumber || balance < 50000}
            className="w-full py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold transition cursor-pointer"
          >
            ثبت درخواست واریز به شبا
          </button>
        </form>
      </div>

      {/* تاریخچه تراکنش‌های کیف پول */}
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-4">
        <h2 className="font-extrabold text-base text-gray-800 dark:text-white">
          گردش حساب و تاریخچه تراکنش‌ها
        </h2>

        {transactions.length === 0 ? (
          <div className="py-8 text-center text-xs sm:text-sm text-gray-400">
            هنوز تراکنشی در کیف پول شما ثبت نشده است.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs sm:text-sm text-start border-collapse">
              <thead>
                <tr className="border-b border-gray-100 dark:border-slate-800 text-gray-400 text-[11px]">
                  <th className="py-3 px-2 font-bold">نوع تراکنش</th>
                  <th className="py-3 px-2 font-bold">شرح</th>
                  <th className="py-3 px-2 font-bold">کد پیگیری</th>
                  <th className="py-3 px-2 font-bold">مبلغ (تومان)</th>
                  <th className="py-3 px-2 font-bold">وضعیت</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-slate-800">
                {transactions.map((tx) => {
                  const info = getTypeLabel(tx.type);
                  return (
                    <tr key={tx._id}>
                      <td className={`py-3 px-2 font-extrabold ${info.color}`}>
                        {info.text}
                      </td>
                      <td className="py-3 px-2 text-gray-600 dark:text-slate-300">
                        {tx.description}
                      </td>
                      <td className="py-3 px-2 font-mono text-xs text-gray-500">
                        {tx.trackingCode}
                      </td>
                      <td className={`py-3 px-2 font-black ${info.color}`} dir="ltr">
                        {info.sign} {(tx.amount || 0).toLocaleString("fa-IR")}
                      </td>
                      <td className="py-3 px-2">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                            tx.status === "COMPLETED"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : tx.status === "REJECTED"
                              ? "bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {tx.status === "COMPLETED"
                            ? "انجام شده"
                            : tx.status === "REJECTED"
                            ? "رد شده"
                            : "در صف واریز بانکی"}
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