"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useSession, signOut } from "next-auth/react";

const STORAGE_KEY = "kasrashop_last_activity";
const WARNING_SECONDS = 30; // نمایش هشدار ۳۰ ثانیه قبل از خروج

export default function IdleLogoutGuard({ timeoutMinutes = 30 }) {
  const { status } = useSession();
  const [secondsLeft, setSecondsLeft] = useState(null);

  const isLoggingOutRef = useRef(false);
  const lastWriteRef = useRef(0);

  const timeoutMs = timeoutMinutes * 60 * 1000;
  const warningMs = WARNING_SECONDS * 1000;

  // ثبت زمان آخرین فعالیت کاربر (با محدودیت نوشتن هر ۵ ثانیه برای حفظ سرعت)
  const recordActivity = useCallback((force = false) => {
    if (typeof window === "undefined") return;
    const now = Date.now();
    if (!force && now - lastWriteRef.current < 5000) return;

    lastWriteRef.current = now;
    localStorage.setItem(STORAGE_KEY, String(now));
    setSecondsLeft(null);
  }, []);

  useEffect(() => {
    if (status !== "authenticated") {
      setSecondsLeft(null);
      isLoggingOutRef.current = false;
      return;
    }

    // ثبت زمان شروع نشست بلافاصله پس از ورود
    recordActivity(true);

    const activityEvents = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ];

    const handleUserActivity = () => {
      // اگر پنجره هشدار باز است، کاربر باید روی دکمه «ادامه حضور» کلیک کند
      if (secondsLeft !== null) return;
      recordActivity(false);
    };

    activityEvents.forEach((event) =>
      window.addEventListener(event, handleUserActivity, { passive: true })
    );

    // همگام‌سازی فعالیت بین تب‌های مختلف مرورگر
    const handleStorageSync = (e) => {
      if (e.key === STORAGE_KEY && e.newValue) {
        setSecondsLeft(null);
      }
    };
    window.addEventListener("storage", handleStorageSync);

    // بررسی وضعیت زمان باقیمانده در هر ثانیه
    const interval = setInterval(async () => {
      if (isLoggingOutRef.current) return;

      const lastActivity = Number(
        localStorage.getItem(STORAGE_KEY) || Date.now()
      );
      const elapsed = Date.now() - lastActivity;
      const remaining = timeoutMs - elapsed;

      if (remaining <= 0) {
        isLoggingOutRef.current = true;
        localStorage.removeItem(STORAGE_KEY);
        await signOut({ callbackUrl: "/login?expired=true" });
      } else if (remaining <= warningMs) {
        setSecondsLeft(Math.ceil(remaining / 1000));
      } else {
        setSecondsLeft(null);
      }
    }, 1000);

    return () => {
      activityEvents.forEach((event) =>
        window.removeEventListener(event, handleUserActivity)
      );
      window.removeEventListener("storage", handleStorageSync);
      clearInterval(interval);
    };
  }, [status, timeoutMs, warningMs, recordActivity, secondsLeft]);

  if (status !== "authenticated" || secondsLeft === null) {
    return null;
  }

  return (
    <div
      dir="rtl"
      className="fixed inset-0 z-[10000] bg-black/60 backdrop-blur-xs flex items-center justify-center p-4 text-start"
    >
      <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-gray-200 dark:border-slate-800 shadow-2xl p-6 space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-600 dark:text-amber-400 flex items-center justify-center text-xl shrink-0">
            ⏳
          </div>
          <div>
            <h3 className="font-extrabold text-base text-gray-900 dark:text-white">
              هشدار پایان زمان نشست کاربری
            </h3>
            <p className="text-xs text-gray-500 dark:text-slate-400 mt-0.5">
              جهت حفظ امنیت حساب کاربری و کیف پول شما
            </p>
          </div>
        </div>

        <p className="text-xs sm:text-sm text-gray-600 dark:text-slate-300 leading-relaxed">
          به دلیل عدم فعالیت در سایت، تا{" "}
          <span className="font-black text-rose-600 dark:text-rose-400 text-base mx-1">
            {secondsLeft.toLocaleString("fa-IR")}
          </span>{" "}
          ثانیه دیگر به صورت خودکار از حساب کاربری خارج خواهید شد.
        </p>

        <div className="flex items-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => recordActivity(true)}
            className="flex-1 py-2.5 px-4 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-extrabold transition cursor-pointer"
          >
            ادامه حضور در سایت
          </button>
          <button
            type="button"
            onClick={async () => {
              isLoggingOutRef.current = true;
              localStorage.removeItem(STORAGE_KEY);
              await signOut({ callbackUrl: "/login" });
            }}
            className="py-2.5 px-4 rounded-xl bg-gray-100 hover:bg-gray-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-gray-700 dark:text-slate-200 text-xs font-bold transition cursor-pointer"
          >
            خروج اکنون
          </button>
        </div>
      </div>
    </div>
  );
}