"use client";

import { useState, useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useSession } from "next-auth/react";

const QUICK_TOPICS = [
  "مشکل در ثبت سفارش یا پرداخت",
  "پیگیری وضعیت ارسال سفارش",
  "سوال درباره مشخصات محصول",
  "گزارش خطا در این صفحه",
];

function getOrCreateGuestId() {
  if (typeof window === "undefined") return "";
  const key = "kasrashop_support_guest_id";
  let id = localStorage.getItem(key);
  if (!id) {
    id = `guest_${Date.now()}_${Math.random().toString(36).slice(2, 9)}`;
    localStorage.setItem(key, id);
  }
  return id;
}

export default function OnlineSupportWidget() {
  const pathname = usePathname();
  const { data: session, status } = useSession();

  const [isOpen, setIsOpen] = useState(false);
  const [chat, setChat] = useState(null);
  const [messageText, setMessageText] = useState("");
  const [guestName, setGuestName] = useState("");
  const [guestContact, setGuestContact] = useState("");
  const [sending, setSending] = useState(false);
  const [guestId, setGuestId] = useState("");

  const messagesEndRef = useRef(null);

  // عدم نمایش ویجت در صفحات پنل مدیریت
  const isAdminRoute = pathname?.startsWith("/admin");

  useEffect(() => {
    setGuestId(getOrCreateGuestId());
  }, []);

  // دریافت پیام‌ها و بررسی پاسخ‌های جدید پشتیبان
  useEffect(() => {
    if (isAdminRoute) return;
    if (status === "loading") return;
    if (status === "unauthenticated" && !guestId) return;

    const fetchChat = async () => {
      try {
        const params = new URLSearchParams();
        if (guestId) params.set("guestId", guestId);
        if (isOpen) params.set("markRead", "true");

        const res = await fetch(`/api/support?${params.toString()}`, {
          cache: "no-store",
        });
        const data = await res.json();
        if (data.chat) {
          setChat(data.chat);
        }
      } catch {}
    };

    fetchChat();
    const interval = setInterval(fetchChat, isOpen ? 4000 : 12000);
    return () => clearInterval(interval);
  }, [isOpen, status, guestId, isAdminRoute]);

  // اسکرول خودکار به آخرین پیام
  useEffect(() => {
    if (isOpen) {
      messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [chat?.messages?.length, isOpen]);

  if (isAdminRoute) return null;

  const handleSendMessage = async (e, overrideText = "") => {
    if (e) e.preventDefault();
    const finalText = (overrideText || messageText).trim();
    if (!finalText || sending) return;

    setSending(true);
    try {
      const res = await fetch("/api/support", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: finalText,
          pageUrl: pathname || "/",
          guestId,
          customerName: guestName.trim(),
          customerContact: guestContact.trim(),
        }),
      });
      const data = await res.json();
      if (res.ok && data.chat) {
        setChat(data.chat);
        if (!overrideText) setMessageText("");
      }
    } finally {
      setSending(false);
    }
  };

  const unreadCount = !isOpen ? chat?.unreadByUser || 0 : 0;
  const messages = Array.isArray(chat?.messages) ? chat.messages : [];

  return (
    <div
      dir="rtl"
      className="fixed bottom-5 left-5 z-[9999] flex flex-col items-end text-start"
    >
      {/* پنجره بازشونده گفتگو */}
      {isOpen && (
        <div className="mb-3.5 w-[calc(100vw-2.5rem)] sm:w-96 rounded-3xl bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-800 shadow-2xl overflow-hidden flex flex-col transition-all">
          {/* هدر پنجره پشتیبانی */}
          <div className="bg-gradient-to-l from-violet-600 via-indigo-600 to-blue-500 p-4 text-white flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-white/15 backdrop-blur-xs flex items-center justify-center shrink-0">
                <svg
                  className="w-6 h-6 text-white"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M4 13v-1a8 8 0 0116 0v1m-16 0a2 2 0 002 2h1a1 1 0 001-1v-3a1 1 0 00-1-1H6a2 2 0 00-2 2zm16 0a2 2 0 01-2 2h-1a1 1 0 01-1-1v-3a1 1 0 011-1h1a2 2 0 012 2zm-2 2v1a3 3 0 01-3 3h-3"
                  />
                </svg>
              </div>
              <div>
                <div className="font-extrabold text-sm">پشتیبانی آنلاین سایت</div>
                <div className="flex items-center gap-1.5 text-[11px] text-blue-100 mt-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                  <span>آنلاین • آماده راهنمایی شما</span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setIsOpen(false)}
              aria-label="بستن پنجره پشتیبانی"
              className="w-8 h-8 rounded-xl bg-white/15 hover:bg-white/25 flex items-center justify-center text-white transition cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* نمایش آدرس صفحه فعلی */}
          <div className="px-4 py-2 bg-gray-50 dark:bg-slate-800/80 border-b border-gray-100 dark:border-slate-800 flex items-center justify-between text-[11px] text-gray-500 dark:text-slate-400">
            <span>صفحه فعلی شما برای پشتیبان ارسال می‌شود</span>
            <span
              className="font-mono text-blue-600 dark:text-blue-400 truncate max-w-36"
              dir="ltr"
            >
              {pathname}
            </span>
          </div>

          {/* بدنه پیام‌ها */}
          <div className="h-80 overflow-y-auto p-4 space-y-3 bg-gray-50/40 dark:bg-slate-950/40">
            {messages.length === 0 ? (
              <div className="space-y-4">
                <div className="p-3.5 rounded-2xl rounded-tr-sm bg-white dark:bg-slate-800 border border-gray-100 dark:border-slate-700 text-xs text-gray-700 dark:text-slate-200 leading-relaxed shadow-2xs">
                  سلام {session?.user?.name || "دوست عزیز"} 👋
                  <br />
                  در هر بخش از سایت که با سوال یا مشکلی مواجه شدید، همین‌جا پیام بفرستید تا کارشناسان ما راهنمایی‌تان کنند.
                </div>

                {/* موضوعات سریع */}
                <div className="space-y-1.5">
                  <div className="text-[11px] font-bold text-gray-400 dark:text-slate-500">
                    انتخاب سریع موضوع:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {QUICK_TOPICS.map((topic) => (
                      <button
                        key={topic}
                        type="button"
                        onClick={() => handleSendMessage(null, topic)}
                        className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 dark:bg-blue-950/60 dark:hover:bg-blue-900/60 text-blue-700 dark:text-blue-300 text-[11px] font-bold transition cursor-pointer"
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            ) : (
              messages.map((msg, idx) => {
                const isUser = msg.sender === "USER";
                return (
                  <div
                    key={msg._id || idx}
                    className={`flex flex-col ${
                      isUser ? "items-start" : "items-end"
                    }`}
                  >
                    <div
                      className={`max-w-[82%] px-3.5 py-2.5 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                        isUser
                          ? "bg-blue-600 text-white rounded-tr-sm"
                          : "bg-white dark:bg-slate-800 text-gray-800 dark:text-slate-100 border border-gray-100 dark:border-slate-700 rounded-tl-sm"
                      }`}
                    >
                      {!isUser && (
                        <div className="text-[10px] font-extrabold text-indigo-600 dark:text-indigo-400 mb-1">
                          {msg.senderName || "پشتیبان آنلاین"}
                        </div>
                      )}
                      <div className="whitespace-pre-line">{msg.text}</div>
                    </div>
                  </div>
                );
              })
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* مشخصات اختیاری برای کاربر مهمان (فقط قبل از اولین پیام) */}
          {status !== "authenticated" && !chat && (
            <div className="px-3.5 py-2.5 bg-gray-50 dark:bg-slate-800/70 border-t border-gray-100 dark:border-slate-800 grid grid-cols-2 gap-2">
              <input
                type="text"
                value={guestName}
                onChange={(e) => setGuestName(e.target.value)}
                placeholder="نام شما (اختیاری)"
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-[11px] text-gray-800 dark:text-white focus:outline-none"
              />
              <input
                type="text"
                dir="ltr"
                value={guestContact}
                onChange={(e) => setGuestContact(e.target.value)}
                placeholder="موبایل یا ایمیل"
                className="px-2.5 py-1.5 rounded-lg bg-white dark:bg-slate-900 border border-gray-200 dark:border-slate-700 text-[11px] text-left font-mono text-gray-800 dark:text-white focus:outline-none"
              />
            </div>
          )}

          {/* فرم ارسال پیام */}
          <form
            onSubmit={(e) => handleSendMessage(e)}
            className="p-3 bg-white dark:bg-slate-900 border-t border-gray-100 dark:border-slate-800 flex items-center gap-2"
          >
            <input
              type="text"
              value={messageText}
              onChange={(e) => setMessageText(e.target.value)}
              placeholder="پیام یا مشکل خود را بنویسید..."
              className="flex-1 px-3.5 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs text-gray-800 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            <button
              type="submit"
              disabled={sending || !messageText.trim()}
              aria-label="ارسال پیام"
              className="w-10 h-10 rounded-xl bg-gradient-to-br from-violet-600 to-blue-500 hover:opacity-95 disabled:opacity-50 text-white flex items-center justify-center shrink-0 transition cursor-pointer"
            >
              <svg
                className="w-4 h-4 rotate-180"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
                strokeWidth={2.2}
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5"
                />
              </svg>
            </button>
          </form>
        </div>
      )}

      {/* دکمه شناور دایره‌ای ثابت در پایین-چپ صفحه */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-label="پشتیبانی آنلاین"
        title="گفتگو با پشتیبان آنلاین"
        className="relative w-14 h-14 rounded-full bg-gradient-to-br from-violet-600 via-indigo-600 to-blue-500 text-white shadow-lg shadow-indigo-600/35 hover:scale-105 active:scale-95 flex items-center justify-center transition-all duration-200 cursor-pointer"
      >
        {isOpen ? (
          <svg
            className="w-6 h-6"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2.2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M19 9l-7 7-7-7"
            />
          </svg>
        ) : (
          <svg
            className="w-7 h-7"
            fill="none"
            viewBox="0 0 24 24"
            stroke="currentColor"
            strokeWidth={2}
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M4 13v-1a8 8 0 0116 0v1m-16 0a2 2 0 002 2h1a1 1 0 001-1v-3a1 1 0 00-1-1H6a2 2 0 00-2 2zm16 0a2 2 0 01-2 2h-1a1 1 0 01-1-1v-3a1 1 0 011-1h1a2 2 0 012 2zm-2 2v1a3 3 0 01-3 3h-3"
            />
          </svg>
        )}

        {unreadCount > 0 && (
          <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-rose-500 text-white text-[11px] font-extrabold flex items-center justify-center ring-2 ring-white dark:ring-slate-950">
            {unreadCount.toLocaleString("fa-IR")}
          </span>
        )}
      </button>
    </div>
  );
}