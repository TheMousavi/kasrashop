"use client";

import { useRef } from "react";
import { useTheme } from "@/components/ThemeProvider";

export default function ThemeToggle() {
  const { theme, toggleTheme, mounted } = useTheme();
  const dragStartX = useRef(null);

  if (!mounted) {
    return (
      <div className="w-16 h-8 rounded-full bg-gray-200 dark:bg-slate-800 animate-pulse" />
    );
  }

  const isDark = theme === "dark";

  const handlePointerDown = (e) => {
    dragStartX.current = e.clientX;
  };

  const handlePointerUp = (e) => {
    if (dragStartX.current === null) return;
    const deltaX = e.clientX - dragStartX.current;
    dragStartX.current = null;

    // تشخیص کشیدن به سمت راست (تاریک) یا چپ (روشن)
    if (deltaX > 12 && !isDark) {
      toggleTheme();
    } else if (deltaX < -12 && isDark) {
      toggleTheme();
    }
  };

  return (
    <button
      type="button"
      dir="ltr"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "فعال‌سازی حالت روشن" : "فعال‌سازی حالت تاریک"}
      title={isDark ? "حالت روشن" : "حالت تاریک"}
      onClick={toggleTheme}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      className={`relative inline-flex items-center w-16 h-8 p-1 rounded-full border transition-colors duration-300 cursor-pointer select-none ${
        isDark
          ? "bg-slate-800 border-slate-700"
          : "bg-blue-50 border-blue-200"
      }`}
    >
      {/* آیکون خورشید ثابت در پس‌زمینه سمت چپ */}
      <span className="w-6 h-6 flex items-center justify-center text-amber-500/70">
        <svg
          className="w-3.5 h-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"
          />
        </svg>
      </span>

      {/* آیکون ماه ثابت در پس‌زمینه سمت راست */}
      <span className="ms-auto w-6 h-6 flex items-center justify-center text-indigo-400/70">
        <svg
          className="w-3.5 h-3.5"
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z"
          />
        </svg>
      </span>

      {/* دایره کشویی متحرک */}
      <span
        className={`absolute top-1 left-1 w-6 h-6 rounded-full shadow-sm flex items-center justify-center transition-transform duration-300 ${
          isDark
            ? "translate-x-8 bg-slate-950 text-amber-300"
            : "translate-x-0 bg-white text-amber-500"
        }`}
      >
        {isDark ? (
          <svg
            className="w-3.5 h-3.5"
            fill="currentColor"
            viewBox="0 0 24 24"
          >
            <path d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
          </svg>
        ) : (
          <svg
            className="w-4 h-4"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z"
            />
          </svg>
        )}
      </span>
    </button>
  );
}