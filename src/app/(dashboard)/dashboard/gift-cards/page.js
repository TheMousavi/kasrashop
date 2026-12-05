"use client";

import { useState, useEffect } from "react";
import Link from "next/link";

export default function UserGiftCardsPage() {
  const [giftCards, setGiftCards] = useState([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState("");

  useEffect(() => {
    fetch("/api/user/gift-cards")
      .then((res) => res.json())
      .then((data) => {
        setGiftCards(Array.isArray(data.giftCards) ? data.giftCards : []);
      })
      .finally(() => setLoading(false));
  }, []);

  const handleCopyCode = (id, code) => {
    if (!code) return;
    navigator.clipboard?.writeText(code);
    setCopiedId(id);
    setTimeout(() => setCopiedId(""), 2500);
  };

  if (loading) {
    return (
      <div className="bg-white dark:bg-slate-900 p-8 rounded-3xl border border-gray-100 dark:border-slate-800 text-center text-sm text-gray-500">
        در حال بررسی کارت‌های هدیه و تخفیف‌های اختصاصی شما...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-1.5">
        <h1 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-white">
          کارت‌های هدیه و کدهای تخفیف هوشمند من
        </h1>
        <p className="text-xs sm:text-sm text-gray-500 dark:text-slate-400">
          این کارت‌های هدیه به صورت خودکار بر اساس تاریخ تولد، تکمیل احراز هویت و کالاهایی که اخیراً بازدید کرده‌اید برای شما صادر می‌شوند.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {giftCards.map((card) => (
          <div
            key={card.id}
            className={`rounded-3xl bg-gradient-to-l ${card.theme} text-white p-6 shadow-md flex flex-col justify-between space-y-5`}
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="px-3 py-1 rounded-full bg-white/15 backdrop-blur-xs text-[11px] font-extrabold">
                  {card.badge}
                </span>
                <span className="text-xs font-extrabold bg-black/20 px-2.5 py-1 rounded-lg">
                  {card.discountText}
                </span>
              </div>

              <h2 className="text-base sm:text-lg font-black leading-snug">
                {card.title}
              </h2>

              <p className="text-xs text-white/85 leading-relaxed">
                {card.description}
              </p>
            </div>

            {card.isUnlocked && card.code ? (
              <div className="pt-3 border-t border-white/20 flex items-center justify-between gap-3">
                <div className="px-3.5 py-2 rounded-xl bg-black/25 font-mono text-xs sm:text-sm font-extrabold tracking-wider">
                  {card.code}
                </div>

                <button
                  type="button"
                  onClick={() => handleCopyCode(card.id, card.code)}
                  className="px-4 py-2 rounded-xl bg-white text-gray-900 hover:bg-gray-100 text-xs font-extrabold transition cursor-pointer"
                >
                  {copiedId === card.id ? "کپی شد ✓" : "کپی کد هدیه"}
                </button>
              </div>
            ) : (
              <div className="pt-3 border-t border-white/15 flex justify-end">
                <Link
                  href="/dashboard/profile"
                  className="px-4 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold transition"
                >
                  تکمیل اطلاعات هویتی برای فعال‌سازی ←
                </Link>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}