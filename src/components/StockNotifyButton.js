"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";
import { useRouter, usePathname } from "next/navigation";

export default function StockNotifyButton({ productId }) {
  const { status } = useSession();
  const router = useRouter();
  const pathname = usePathname();

  const [subscribed, setSubscribed] = useState(false);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (status !== "authenticated" || !productId) return;

    fetch(`/api/products/stock-alert?productId=${encodeURIComponent(productId)}`)
      .then((res) => res.json())
      .then((data) => {
        setSubscribed(Boolean(data.subscribed));
      })
      .catch(() => {});
  }, [status, productId]);

  const handleToggleAlert = async () => {
    if (status !== "authenticated") {
      router.push(`/login?callbackUrl=${encodeURIComponent(pathname || "/products")}`);
      return;
    }

    setLoading(true);
    setMessage("");
    try {
      const res = await fetch("/api/products/stock-alert", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      const data = await res.json();
      if (res.ok) {
        setSubscribed(Boolean(data.subscribed));
        setMessage(data.message || "");
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleToggleAlert}
        disabled={loading}
        className={`w-full py-3.5 px-5 rounded-2xl font-extrabold text-xs sm:text-sm flex items-center justify-center gap-2 border transition cursor-pointer ${
          subscribed
            ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300"
            : "bg-amber-50 hover:bg-amber-100 dark:bg-amber-950/40 dark:hover:bg-amber-900/50 border-amber-300 dark:border-amber-800 text-amber-800 dark:text-amber-300"
        }`}
      >
        <span>🔔</span>
        <span>
          {loading
            ? "در حال ثبت..."
            : subscribed
            ? "اطلاع‌رسانی موجودی فعال است (لغو اطلاع‌رسانی)"
            : "موجود شد خبرم کن"}
        </span>
      </button>

      {message && (
        <p className="text-[11px] font-bold text-emerald-600 dark:text-emerald-400">
          {message}
        </p>
      )}
    </div>
  );
}