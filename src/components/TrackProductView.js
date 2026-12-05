"use client";

import { useEffect } from "react";

const STORAGE_KEY = "kasrashop_recent_views";

export default function TrackProductView({ productId }) {
  useEffect(() => {
    if (!productId) return;
    const id = String(productId);

    // ذخیره محلی در مرورگر (حتی قبل از ورود کاربر)
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      const list = Array.isArray(parsed) ? parsed.filter((x) => x !== id) : [];
      localStorage.setItem(STORAGE_KEY, JSON.stringify([id, ...list].slice(0, 20)));
    } catch {}

    // ثبت در حساب کاربری در دیتابیس
    fetch("/api/user/recent-views", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId: id }),
      keepalive: true,
    }).catch(() => {});
  }, [productId]);

  return null;
}