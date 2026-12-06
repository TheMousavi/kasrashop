"use client";

import { useState, useEffect, useRef } from "react";

export default function AdminSupportPage() {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [replyText, setReplyText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const endRef = useRef(null);

  const loadChats = async () => {
    try {
      const res = await fetch("/api/support?mode=admin", { cache: "no-store" });
      const data = await res.json();
      if (Array.isArray(data.chats)) {
        setChats(data.chats);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadChats();
    const timer = setInterval(loadChats, 5000);
    return () => clearInterval(timer);
  }, []);

  const handleSelectChat = async (chatId) => {
    const res = await fetch(`/api/support/${chatId}`, { cache: "no-store" });
    const data = await res.json();
    if (data.chat) {
      setSelectedChat(data.chat);
      setChats((prev) =>
        prev.map((c) => (c._id === chatId ? { ...c, unreadByAdmin: 0 } : c))
      );
      setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
    }
  };

  // به‌روزرسانی خودکار پیام‌های چت بازشده
  useEffect(() => {
    if (!selectedChat?._id) return;
    const timer = setInterval(async () => {
      const res = await fetch(`/api/support/${selectedChat._id}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (data.chat) setSelectedChat(data.chat);
    }, 4000);
    return () => clearInterval(timer);
  }, [selectedChat?._id]);

  const handleSendReply = async (e) => {
    e.preventDefault();
    if (!replyText.trim() || !selectedChat?._id || sending) return;

    setSending(true);
    try {
      const res = await fetch(`/api/support/${selectedChat._id}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: replyText.trim() }),
      });
      const data = await res.json();
      if (res.ok && data.chat) {
        setSelectedChat(data.chat);
        setReplyText("");
        loadChats();
        setTimeout(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), 100);
      }
    } finally {
      setSending(false);
    }
  };

  return (
    <div dir="rtl" className="w-full p-4 sm:p-6 space-y-5 text-start">
      <div className="bg-white dark:bg-slate-900 p-5 rounded-3xl border border-gray-100 dark:border-slate-800 flex items-center justify-between">
        <div>
          <h1 className="text-lg sm:text-xl font-extrabold text-gray-800 dark:text-white">
            مرکز پشتیبانی آنلاین و پاسخ‌گویی به کاربران
          </h1>
          <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
            مشاهده گفتگوهای کاربران، صفحه محل بروز مشکل و ارسال پاسخ آنی
          </p>
        </div>
        <span className="px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 text-xs font-extrabold">
          {chats.length.toLocaleString("fa-IR")} گفتگو
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* لیست گفتگوهای کاربران */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 overflow-hidden">
          <div className="p-4 border-b border-gray-100 dark:border-slate-800 font-extrabold text-xs text-gray-700 dark:text-slate-200">
            گفتگوهای دریافت‌شده
          </div>

          {loading ? (
            <div className="p-6 text-center text-xs text-gray-400">
              در حال بارگذاری گفتگوها...
            </div>
          ) : chats.length === 0 ? (
            <div className="p-8 text-center text-xs text-gray-400">
              هنوز پیامی از طرف کاربران ثبت نشده است.
            </div>
          ) : (
            <div className="divide-y divide-gray-100 dark:divide-slate-800 max-h-[32rem] overflow-y-auto">
              {chats.map((c) => {
                const isSelected = selectedChat?._id === c._id;
                const lastMsg = c.messages?.[c.messages.length - 1];
                return (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => handleSelectChat(c._id)}
                    className={`w-full text-start p-4 transition cursor-pointer flex items-start justify-between gap-2 ${
                      isSelected
                        ? "bg-blue-50/80 dark:bg-blue-950/40"
                        : "hover:bg-gray-50 dark:hover:bg-slate-800/60"
                    }`}
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex items-center gap-2">
                        <span className="font-extrabold text-xs text-gray-800 dark:text-white truncate">
                          {c.customerName}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold ${
                            c.status === "ANSWERED"
                              ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300"
                              : "bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300"
                          }`}
                        >
                          {c.status === "ANSWERED" ? "پاسخ داده شده" : "در انتظار پاسخ"}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 dark:text-slate-400 truncate">
                        {lastMsg?.text || "..."}
                      </p>
                      <div className="text-[10px] font-mono text-blue-600 dark:text-blue-400 truncate" dir="ltr">
                        {c.currentPage}
                      </div>
                    </div>

                    {c.unreadByAdmin > 0 && (
                      <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-extrabold flex items-center justify-center shrink-0">
                        {c.unreadByAdmin.toLocaleString("fa-IR")}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* پنجره چت و ارسال پاسخ ادمین */}
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 rounded-3xl border border-gray-100 dark:border-slate-800 overflow-hidden flex flex-col h-[36rem]">
          {!selectedChat ? (
            <div className="flex-1 flex items-center justify-center text-xs sm:text-sm text-gray-400">
              یک گفتگو را از لیست سمت راست انتخاب کنید تا پیام‌ها نمایش داده شوند.
            </div>
          ) : (
            <>
              {/* اطلاعات کاربر و صفحه محل مشکل */}
              <div className="p-4 border-b border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/60 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-extrabold text-sm text-gray-800 dark:text-white">
                    {selectedChat.customerName}
                  </div>
                  {selectedChat.customerContact && (
                    <div className="text-[11px] font-mono text-gray-500 dark:text-slate-400">
                      {selectedChat.customerContact}
                    </div>
                  )}
                </div>

                <div className="text-xs bg-white dark:bg-slate-900 px-3 py-1.5 rounded-xl border border-gray-200 dark:border-slate-700">
                  <span className="text-gray-400 ml-1.5">صفحه کاربر:</span>
                  <span className="font-mono font-bold text-blue-600 dark:text-blue-400" dir="ltr">
                    {selectedChat.currentPage}
                  </span>
                </div>
              </div>

              {/* پیام‌ها */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {selectedChat.messages?.map((m, idx) => {
                  const isAdmin = m.sender === "ADMIN";
                  return (
                    <div
                      key={m._id || idx}
                      className={`flex flex-col ${
                        isAdmin ? "items-start" : "items-end"
                      }`}
                    >
                      <div
                        className={`max-w-[80%] px-4 py-2.5 rounded-2xl text-xs leading-relaxed ${
                          isAdmin
                            ? "bg-blue-600 text-white rounded-tr-sm"
                            : "bg-gray-100 dark:bg-slate-800 text-gray-800 dark:text-slate-100 rounded-tl-sm"
                        }`}
                      >
                        <div className="text-[10px] opacity-75 font-bold mb-1">
                          {m.senderName}
                        </div>
                        <div className="whitespace-pre-line">{m.text}</div>
                      </div>
                    </div>
                  );
                })}
                <div ref={endRef} />
              </div>

              {/* فرم ارسال پاسخ ادمین */}
              <form
                onSubmit={handleSendReply}
                className="p-3.5 border-t border-gray-100 dark:border-slate-800 flex items-center gap-2"
              >
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="پاسخ خود را برای کاربر بنویسید..."
                  className="flex-1 px-4 py-2.5 rounded-xl bg-gray-100 dark:bg-slate-800 text-xs sm:text-sm text-gray-800 dark:text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs sm:text-sm font-extrabold transition cursor-pointer"
                >
                  {sending ? "در حال ارسال..." : "ارسال پاسخ"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    </div>
  );
}