"use client";

import { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";

function normalizeDigits(str) {
  return String(str || "")
    .replace(/[۰-۹]/g, (d) => "۰۱۲۳۴۵۶۷۸۹".indexOf(d))
    .replace(/[٠-٩]/g, (d) => "٠١٢٣٤٥٦٧٨٩".indexOf(d))
    .replace(/[^\d]/g, "");
}

function TomanBadge() {
  return (
    <span className="inline-flex flex-col items-center justify-center leading-none text-[10px] font-extrabold text-gray-600 dark:text-slate-300 select-none shrink-0">
      <span className="text-[8px] -mb-0.5">ن</span>
      <span>توما</span>
    </span>
  );
}

export default function PriceRangeFilter({
  minLimit = 0,
  maxLimit = 50000000,
  initialMin = "",
  initialMax = "",
}) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const safeMinLimit = Math.max(0, Number(minLimit) || 0);
  const safeMaxLimit =
    Number(maxLimit) > safeMinLimit ? Number(maxLimit) : safeMinLimit + 1000000;
  const rangeSpan = safeMaxLimit - safeMinLimit;

  const step =
    rangeSpan >= 20000000
      ? 100000
      : rangeSpan >= 2000000
      ? 50000
      : rangeSpan >= 200000
      ? 10000
      : 1000;

  const clampMin = useCallback(
    (val) => {
      const n = Number(val);
      if (val === "" || val === null || val === undefined || Number.isNaN(n)) {
        return safeMinLimit;
      }
      return Math.min(Math.max(n, safeMinLimit), safeMaxLimit);
    },
    [safeMinLimit, safeMaxLimit]
  );

  const clampMax = useCallback(
    (val) => {
      const n = Number(val);
      if (val === "" || val === null || val === undefined || Number.isNaN(n)) {
        return safeMaxLimit;
      }
      return Math.max(Math.min(n, safeMaxLimit), safeMinLimit);
    },
    [safeMinLimit, safeMaxLimit]
  );

  const [isOpen, setIsOpen] = useState(true);
  const [minVal, setMinVal] = useState(() => clampMin(initialMin));
  const [maxVal, setMaxVal] = useState(() => clampMax(initialMax));
  const [draggingThumb, setDraggingThumb] = useState(null); // "min" | "max" | null

  const trackRef = useRef(null);
  const latestValuesRef = useRef({ min: minVal, max: maxVal });

  useEffect(() => {
    latestValuesRef.current = { min: minVal, max: maxVal };
  }, [minVal, maxVal]);

  useEffect(() => {
    setMinVal(clampMin(initialMin));
    setMaxVal(clampMax(initialMax));
  }, [initialMin, initialMax, clampMin, clampMax]);

  const applyPriceToUrl = useCallback(
    (nextMin, nextMax) => {
      const params = new URLSearchParams(searchParams?.toString() || "");

      if (nextMin > safeMinLimit) {
        params.set("minPrice", String(nextMin));
      } else {
        params.delete("minPrice");
      }

      if (nextMax < safeMaxLimit) {
        params.set("maxPrice", String(nextMax));
      } else {
        params.delete("maxPrice");
      }

      const qs = params.toString();
      router.push(qs ? `/products?${qs}` : "/products", { scroll: false });
    },
    [router, searchParams, safeMinLimit, safeMaxLimit]
  );

  // تبدیل مختصات افقی موس/لمس در حالت راست‌به‌چپ (RTL) به مبلغ
  const clientXToPrice = useCallback(
    (clientX) => {
      const track = trackRef.current;
      if (!track) return safeMinLimit;

      const rect = track.getBoundingClientRect();
      if (rect.width <= 0) return safeMinLimit;

      // در RTL سمت راست = ۰٪ (ارزان‌ترین) و سمت چپ = ۱۰۰٪ (گران‌ترین)
      const ratio = Math.min(1, Math.max(0, (rect.right - clientX) / rect.width));

      if (ratio <= 0.01) return safeMinLimit;
      if (ratio >= 0.99) return safeMaxLimit;

      const rawPrice = safeMinLimit + ratio * rangeSpan;
      const stepped = Math.round(rawPrice / step) * step;
      return Math.min(safeMaxLimit, Math.max(safeMinLimit, stepped));
    },
    [safeMinLimit, safeMaxLimit, rangeSpan, step]
  );

  // مدیریت حرکت روان نشانگر هنگام کشیدن موس یا انگشت
  useEffect(() => {
    if (!draggingThumb) return;

    const handlePointerMove = (e) => {
      e.preventDefault();
      const targetPrice = clientXToPrice(e.clientX);

      if (draggingThumb === "min") {
        const nextMin = Math.min(targetPrice, latestValuesRef.current.max);
        setMinVal(nextMin);
      } else if (draggingThumb === "max") {
        const nextMax = Math.max(targetPrice, latestValuesRef.current.min);
        setMaxVal(nextMax);
      }
    };

    const handlePointerUp = () => {
      setDraggingThumb(null);
      applyPriceToUrl(latestValuesRef.current.min, latestValuesRef.current.max);
    };

    window.addEventListener("pointermove", handlePointerMove, { passive: false });
    window.addEventListener("pointerup", handlePointerUp);

    return () => {
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
    };
  }, [draggingThumb, clientXToPrice, applyPriceToUrl]);

  const handleTrackPointerDown = (e) => {
    e.preventDefault();
    const clickedPrice = clientXToPrice(e.clientX);
    const distToMin = Math.abs(clickedPrice - minVal);
    const distToMax = Math.abs(clickedPrice - maxVal);

    if (distToMin <= distToMax) {
      const nextMin = Math.min(clickedPrice, maxVal);
      setMinVal(nextMin);
      latestValuesRef.current.min = nextMin;
      setDraggingThumb("min");
    } else {
      const nextMax = Math.max(clickedPrice, minVal);
      setMaxVal(nextMax);
      latestValuesRef.current.max = nextMax;
      setDraggingThumb("max");
    }
  };

  const handleMinInputChange = (e) => {
    const raw = normalizeDigits(e.target.value);
    const num = raw === "" ? safeMinLimit : Number(raw);
    const clamped = Math.min(Math.max(num, safeMinLimit), maxVal);
    setMinVal(clamped);
  };

  const handleMaxInputChange = (e) => {
    const raw = normalizeDigits(e.target.value);
    const num = raw === "" ? safeMaxLimit : Number(raw);
    const clamped = Math.max(Math.min(num, safeMaxLimit), minVal);
    setMaxVal(clamped);
  };

  const isFiltered = minVal > safeMinLimit || maxVal < safeMaxLimit;
  const minPercent = ((minVal - safeMinLimit) / rangeSpan) * 100;
  const maxPercent = ((maxVal - safeMinLimit) / rangeSpan) * 100;

  return (
    <div className="pt-3 border-t border-gray-100 dark:border-slate-800 space-y-3 select-none">
      {/* مقادیر مخفی جهت هماهنگی با فرم کلی فیلترها */}
      <input
        type="hidden"
        name="minPrice"
        value={minVal > safeMinLimit ? minVal : ""}
      />
      <input
        type="hidden"
        name="maxPrice"
        value={maxVal < safeMaxLimit ? maxVal : ""}
      />

      {/* هدر بازشونده محدوده قیمت */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        className="w-full flex items-center justify-between py-1 text-start cursor-pointer"
      >
        <div className="flex items-center gap-2">
          <span className="text-xs font-extrabold text-gray-800 dark:text-white">
            محدوده قیمت
          </span>
          {isFiltered && (
            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 dark:bg-blue-400" />
          )}
        </div>

        <svg
          className={`w-4 h-4 text-gray-500 dark:text-slate-400 transition-transform duration-200 ${
            isOpen ? "rotate-180" : ""
          }`}
          fill="none"
          viewBox="0 0 24 24"
          stroke="currentColor"
          strokeWidth={2}
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            d="M19 9l-7 7-7-7"
          />
        </svg>
      </button>

      {isOpen && (
        <div className="space-y-4 pt-1">
          {/* ردیف «از» */}
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 dark:border-slate-700 pb-2">
            <span className="text-xs font-medium text-gray-500 dark:text-slate-400 shrink-0">
              از
            </span>
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              aria-label="حداقل قیمت"
              value={minVal.toLocaleString("fa-IR")}
              onChange={handleMinInputChange}
              onBlur={() => applyPriceToUrl(minVal, maxVal)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyPriceToUrl(minVal, maxVal);
                }
              }}
              className="w-full bg-transparent text-left font-black text-base sm:text-lg text-gray-800 dark:text-white tracking-tight focus:outline-none"
            />
            <TomanBadge />
          </div>

          {/* ردیف «تا» */}
          <div className="flex items-center justify-between gap-2 border-b border-gray-200 dark:border-slate-700 pb-2">
            <span className="text-xs font-medium text-gray-500 dark:text-slate-400 shrink-0">
              تا
            </span>
            <input
              type="text"
              inputMode="numeric"
              dir="ltr"
              aria-label="حداکثر قیمت"
              value={maxVal.toLocaleString("fa-IR")}
              onChange={handleMaxInputChange}
              onBlur={() => applyPriceToUrl(minVal, maxVal)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  applyPriceToUrl(minVal, maxVal);
                }
              }}
              className="w-full bg-transparent text-left font-black text-base sm:text-lg text-gray-800 dark:text-white tracking-tight focus:outline-none"
            />
            <TomanBadge />
          </div>

          {/* نوار اسلایدر دوطرفه قابل کشیدن */}
          <div className="pt-2 space-y-2 px-1.5">
            <div
              ref={trackRef}
              onPointerDown={handleTrackPointerDown}
              dir="rtl"
              className="relative h-6 flex items-center cursor-pointer touch-none"
            >
              {/* خط پس‌زمینه خاکستری */}
              <div className="w-full h-1.5 rounded-full bg-gray-200 dark:bg-slate-700" />

              {/* خط آبی محدوده انتخاب‌شده */}
              <div
                className="absolute h-1.5 rounded-full bg-blue-600 pointer-events-none"
                style={{
                  right: `${minPercent}%`,
                  width: `${Math.max(0, maxPercent - minPercent)}%`,
                }}
              />

              {/* نشانگر حداقل قیمت (سمت راست - ارزان‌ترین) */}
              <button
                type="button"
                aria-label="نشانگر حداقل قیمت"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDraggingThumb("min");
                }}
                style={{
                  right: `${minPercent}%`,
                  zIndex: draggingThumb === "min" ? 30 : 20,
                }}
                className={`absolute translate-x-1/2 w-5 h-5 rounded-full bg-blue-600 border-2 border-white dark:border-slate-900 shadow-md transition-transform ${
                  draggingThumb === "min"
                    ? "scale-125 ring-4 ring-blue-500/25 cursor-grabbing"
                    : "hover:scale-110 cursor-grab"
                }`}
              />

              {/* نشانگر حداکثر قیمت (سمت چپ - گران‌ترین) */}
              <button
                type="button"
                aria-label="نشانگر حداکثر قیمت"
                onPointerDown={(e) => {
                  e.stopPropagation();
                  setDraggingThumb("max");
                }}
                style={{
                  right: `${maxPercent}%`,
                  zIndex: draggingThumb === "max" ? 30 : 25,
                }}
                className={`absolute translate-x-1/2 w-5 h-5 rounded-full bg-blue-600 border-2 border-white dark:border-slate-900 shadow-md transition-transform ${
                  draggingThumb === "max"
                    ? "scale-125 ring-4 ring-blue-500/25 cursor-grabbing"
                    : "hover:scale-110 cursor-grab"
                }`}
              />
            </div>

            {/* خط‌کش نقطه‌چین زیر اسلایدر */}
            <div className="flex items-center justify-between px-0.5">
              {[0, 1, 2, 3, 4, 5].map((tick) => (
                <span
                  key={tick}
                  className="w-0.5 h-1.5 rounded-full bg-gray-300 dark:bg-slate-600"
                />
              ))}
            </div>

            {/* برچسب‌های ارزان‌ترین و گران‌ترین */}
            <div className="flex items-center justify-between text-[11px] font-medium text-gray-500 dark:text-slate-400">
              <span>ارزان‌ترین</span>
              <span>گران‌ترین</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}