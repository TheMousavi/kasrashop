import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export default async function DashboardLayout({ children }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  return (
    <div dir="rtl" className="min-h-screen flex bg-gray-50 text-right">
      {/* سایدبار مشتری در سمت راست */}
      <aside className="w-60 bg-white border-l border-gray-200 p-6 flex flex-col gap-4 shrink-0">
        <h2 className="text-lg font-bold text-gray-800 border-b pb-4">
          حساب کاربری من
        </h2>
        <nav className="flex flex-col gap-2 text-sm text-gray-700">
          <Link href="/dashboard" className="hover:bg-blue-50 hover:text-blue-600 p-2.5 rounded-lg transition">
            اطلاعات حساب
          </Link>
          <Link href="/dashboard/orders" className="hover:bg-blue-50 hover:text-blue-600 p-2.5 rounded-lg transition">
            سفارش‌های من
          </Link>
          <Link href="/dashboard/wishlist" className="hover:bg-blue-50 hover:text-blue-600 p-2.5 rounded-lg transition">
  علاقه‌مندی‌های من
</Link>
          <Link href="/" className="mt-8 text-gray-400 hover:text-gray-700 p-2.5 transition">
            → بازگشت به فروشگاه
          </Link>
        </nav>
      </aside>

      {/* محتوای پنل کاربر */}
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}