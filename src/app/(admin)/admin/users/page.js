"use client";

import { useState, useEffect } from "react";
import { useSession } from "next-auth/react";

async function parseSafeJson(res) {
  const text = await res.text();
  if (!text) return {};
  try {
    return JSON.parse(text);
  } catch {
    return { message: `پاسخ نامعتبر از سرور (کد: ${res.status})` };
  }
}

export default function AdminUsersPage() {
  const { data: session } = useSession();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [processingId, setProcessingId] = useState(null);
  const [filterType, setFilterType] = useState("ALL");
  const [searchQuery, setSearchQuery] = useState("");
  const [message, setMessage] = useState({ type: "", text: "" });

  const fetchUsers = async () => {
    try {
      const res = await fetch("/api/users");
      const data = await parseSafeJson(res);
      if (res.ok) {
        setUsers(data.users || []);
      } else {
        setMessage({
          type: "error",
          text: data.message || "خطا در دریافت لیست کاربران.",
        });
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  // تغییر نقش کاربر بین USER و ADMIN
  const handleRoleChange = async (userId, newRole) => {
    setProcessingId(userId);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`/api/users/${userId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ role: newRole }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در تغییر نقش کاربر.",
        });
      } else {
        setMessage({ type: "success", text: data.message });
        setUsers((prev) =>
          prev.map((u) => (u._id === userId ? { ...u, role: newRole } : u))
        );
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setProcessingId(null);
    }
  };

  // مسدود کردن یا رفع مسدودیت حساب کاربر
  const handleToggleBlock = async (user) => {
    const nextBlockedState = !user.isBlocked;
    const confirmText = nextBlockedState
      ? `آیا از مسدود کردن حساب «${user.name}» مطمئن هستید؟`
      : `آیا می‌خواهید مسدودیت حساب «${user.name}» را برطرف کنید؟`;

    if (!window.confirm(confirmText)) return;

    setProcessingId(user._id);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isBlocked: nextBlockedState }),
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در تغییر وضعیت مسدودیت.",
        });
      } else {
        setMessage({ type: "success", text: data.message });
        setUsers((prev) =>
          prev.map((u) =>
            u._id === user._id ? { ...u, isBlocked: nextBlockedState } : u
          )
        );
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setProcessingId(null);
    }
  };

  // حذف کامل کاربر
  const handleDeleteUser = async (user) => {
    if (
      !window.confirm(
        `آیا از حذف دائمی حساب کاربری «${user.name}» مطمئن هستید؟ این عملیات قابل بازگشت نیست.`
      )
    ) {
      return;
    }

    setProcessingId(user._id);
    setMessage({ type: "", text: "" });

    try {
      const res = await fetch(`/api/users/${user._id}`, {
        method: "DELETE",
      });

      const data = await parseSafeJson(res);
      if (!res.ok) {
        setMessage({
          type: "error",
          text: data.message || "خطا در حذف کاربر.",
        });
      } else {
        setMessage({ type: "success", text: data.message });
        setUsers((prev) => prev.filter((u) => u._id !== user._id));
      }
    } catch {
      setMessage({ type: "error", text: "خطا در ارتباط با سرور." });
    } finally {
      setProcessingId(null);
    }
  };

  // محاسبه آمار بالای صفحه
  const adminsCount = users.filter((u) => u.role === "ADMIN").length;
  const blockedCount = users.filter((u) => u.isBlocked).length;

  // اعمال فیلتر و جستجو
  const filteredUsers = users.filter((user) => {
    if (filterType === "ADMINS" && user.role !== "ADMIN") return false;
    if (filterType === "CUSTOMERS" && user.role !== "USER") return false;
    if (filterType === "BLOCKED" && !user.isBlocked) return false;

    const query = searchQuery.toLowerCase().trim();
    if (!query) return true;

    return (
      user.name?.toLowerCase().includes(query) ||
      user.email?.toLowerCase().includes(query) ||
      user.phone?.includes(query)
    );
  });

  return (
    <div dir="rtl" className="w-full space-y-6 text-start">
      {/* هدر تمام‌عرض */}
      <div className="w-full bg-white p-6 rounded-2xl shadow-sm border border-gray-100 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-bold text-gray-800">
            مدیریت کاربران و سطوح دسترسی
          </h1>
          <p className="text-sm text-gray-500 mt-1">
            مشاهده اعضا، ارتقای کاربران به مدیر فروشگاه و مدیریت حساب‌های مسدودشده
          </p>
        </div>
        <button
          type="button"
          onClick={fetchUsers}
          className="text-xs font-medium px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
        >
          به‌روزرسانی لیست
        </button>
      </div>

      {/* کارت‌های آمار کاربران */}
      <div className="w-full grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <span className="text-xs text-gray-500">کل کاربران ثبت‌نام‌شده</span>
          <div className="text-2xl font-extrabold text-gray-800 mt-1">
            {users.length.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-gray-500">نفر</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <span className="text-xs text-gray-500">مدیران فروشگاه</span>
          <div className="text-2xl font-extrabold text-blue-600 mt-1">
            {adminsCount.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-gray-500">مدیر</span>
          </div>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-gray-100 shadow-sm">
          <span className="text-xs text-gray-500">حساب‌های مسدودشده</span>
          <div className="text-2xl font-extrabold text-red-600 mt-1">
            {blockedCount.toLocaleString("fa-IR")}{" "}
            <span className="text-xs font-normal text-gray-500">حساب</span>
          </div>
        </div>
      </div>

      {/* پیام وضعیت */}
      {message.text && (
        <div
          className={`w-full p-4 rounded-xl text-sm border ${
            message.type === "success"
              ? "bg-green-50 border-green-200 text-green-700"
              : "bg-red-50 border-red-200 text-red-600"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* باکس فیلتر و جدول کاربران */}
      <div className="w-full bg-white p-6 rounded-2xl shadow-sm border border-gray-100 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-gray-100 pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setFilterType("ALL")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filterType === "ALL"
                  ? "bg-slate-900 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              همه ({users.length.toLocaleString("fa-IR")})
            </button>
            <button
              type="button"
              onClick={() => setFilterType("CUSTOMERS")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filterType === "CUSTOMERS"
                  ? "bg-blue-600 text-white"
                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
              }`}
            >
              مشتریان ({(users.length - adminsCount).toLocaleString("fa-IR")})
            </button>
            <button
              type="button"
              onClick={() => setFilterType("ADMINS")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filterType === "ADMINS"
                  ? "bg-amber-600 text-white"
                  : "bg-amber-50 text-amber-700 hover:bg-amber-100"
              }`}
            >
              مدیران ({adminsCount.toLocaleString("fa-IR")})
            </button>
            <button
              type="button"
              onClick={() => setFilterType("BLOCKED")}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                filterType === "BLOCKED"
                  ? "bg-red-600 text-white"
                  : "bg-red-50 text-red-600 hover:bg-red-100"
              }`}
            >
              مسدودشده‌ها ({blockedCount.toLocaleString("fa-IR")})
            </button>
          </div>

          <input
            type="text"
            placeholder="جستجو با نام، ایمیل یا موبایل..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full lg:w-72 px-3.5 py-2 border border-gray-300 rounded-xl text-xs focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        {loading ? (
          <p className="text-sm text-gray-500 py-8 text-center">
            در حال بارگذاری اطلاعات کاربران...
          </p>
        ) : filteredUsers.length === 0 ? (
          <div className="text-center py-12 text-gray-400 text-sm">
            کاربری مطابق با فیلتر انتخابی یافت نشد.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-start border-collapse">
              <thead>
                <tr className="border-b border-gray-200 text-gray-500 bg-gray-50 text-xs">
                  <th className="py-3 px-4 font-medium rounded-tr-lg">
                    نام و ایمیل کاربر
                  </th>
                  <th className="py-3 px-4 font-medium">موبایل</th>
                  <th className="py-3 px-4 font-medium">سفارش‌ها</th>
                  <th className="py-3 px-4 font-medium">آخرین ورود</th>
                  <th className="py-3 px-4 font-medium">نقش دسترسی</th>
                  <th className="py-3 px-4 font-medium">وضعیت حساب</th>
                  <th className="py-3 px-4 font-medium rounded-tl-lg text-end">
                    عملیات
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 text-xs">
                {filteredUsers.map((user) => {
                  const isCurrentUser = session?.user?.id === user._id;

                  return (
                    <tr key={user._id} className="hover:bg-gray-50/80 transition">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-gray-800">
                            {user.name}
                          </span>
                          {isCurrentUser && (
                            <span className="text-[10px] bg-blue-100 text-blue-700 font-medium px-2 py-0.5 rounded-full">
                              حساب شما
                            </span>
                          )}
                        </div>
                        <div className="text-gray-400 font-mono text-[11px] mt-0.5">
                          {user.email}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-gray-600 font-mono">
                        {user.phone || "—"}
                      </td>

                      <td className="py-3.5 px-4 text-gray-700 font-medium">
                        {user.orderCount.toLocaleString("fa-IR")} سفارش
                      </td>

                      <td className="py-3.5 px-4 text-gray-500">
                        {user.lastLogin
                          ? new Date(user.lastLogin).toLocaleDateString("fa-IR")
                          : "ثبت نشده"}
                      </td>

                      <td className="py-3.5 px-4">
                        <select
                          value={user.role}
                          disabled={isCurrentUser || processingId === user._id}
                          onChange={(e) =>
                            handleRoleChange(user._id, e.target.value)
                          }
                          className={`px-2.5 py-1.5 border rounded-lg text-xs font-medium focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-60 cursor-pointer ${
                            user.role === "ADMIN"
                              ? "bg-amber-50 border-amber-200 text-amber-800"
                              : "bg-white border-gray-300 text-gray-700"
                          }`}
                        >
                          <option value="USER">کاربر عادی</option>
                          <option value="ADMIN">مدیر فروشگاه</option>
                        </select>
                      </td>

                      <td className="py-3.5 px-4">
                        {user.isBlocked ? (
                          <span className="inline-block px-2.5 py-1 rounded-full bg-red-50 text-red-600 border border-red-200 font-medium">
                            مسدود شده
                          </span>
                        ) : (
                          <span className="inline-block px-2.5 py-1 rounded-full bg-green-50 text-green-700 border border-green-200 font-medium">
                            فعال
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-end">
                        {isCurrentUser ? (
                          <span className="text-gray-400 text-[11px]">
                            غیرقابل تغییر
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-3">
                            <button
                              type="button"
                              disabled={processingId === user._id}
                              onClick={() => handleToggleBlock(user)}
                              className={`font-medium cursor-pointer ${
                                user.isBlocked
                                  ? "text-green-600 hover:text-green-800"
                                  : "text-amber-600 hover:text-amber-800"
                              }`}
                            >
                              {user.isBlocked ? "رفع مسدودیت" : "مسدود کردن"}
                            </button>

                            <button
                              type="button"
                              disabled={processingId === user._id}
                              onClick={() => handleDeleteUser(user)}
                              className="text-red-500 hover:text-red-700 font-medium cursor-pointer"
                            >
                              حذف
                            </button>
                          </div>
                        )}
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