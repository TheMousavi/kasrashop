import Link from "next/link";
import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/app/api/auth/[...nextauth]/route";

export default async function AdminLayout({ children }) {
  const session = await getServerSession(authOptions);

  if (!session) {
    redirect("/login");
  }

  if (session.user?.role !== "ADMIN") {
    redirect("/");
  }

  return (
    <div dir="rtl" className="min-h-screen flex bg-gray-100 text-right">
      {/* سایدبار مدیریت در سمت راست */}
      <aside className="w-64 bg-slate-900 text-white p-6 flex flex-col gap-4 shrink-0">
        <h2 className="text-xl font-bold border-b border-slate-700 pb-4">
          پنل مدیریت KasraShop
        </h2>
        <nav className="flex flex-col gap-2 text-sm">
          <Link href="/admin" className="hover:bg-slate-800 p-2.5 rounded-lg transition">
            داشبورد
          </Link>
          <Link href="/admin/categories" className="hover:bg-slate-800 p-2.5 rounded-lg transition">
            دسته‌بندی‌ها
          </Link>
          <Link href="/admin/products" className="hover:bg-slate-800 p-2.5 rounded-lg transition">
            مدیریت محصولات
          </Link>
          <Link href="/admin/orders" className="hover:bg-slate-800 p-2.5 rounded-lg transition">
            سفارشات
          </Link>
          <Link href="/admin/reviews" className="hover:bg-slate-800 p-2.5 rounded-lg transition">
  نظرات کاربران
</Link>
<Link href="/admin/coupons" className="hover:bg-slate-800 p-2.5 rounded-lg transition">
  کدهای تخفیف
</Link>
<Link href="/admin/users" className="hover:bg-slate-800 p-2.5 rounded-lg transition">
  مدیریت کاربران
</Link>
          <Link href="/admin/settings" className="hover:bg-slate-800 p-2.5 rounded-lg transition">
            تنظیمات و ظاهر سایت
          </Link>
          <Link href="/" className="mt-8 text-slate-400 hover:text-white p-2.5 transition">
            → بازگشت به فروشگاه
          </Link>
        </nav>
      </aside>

      {/* محتوای اصلی در سمت چپ */}
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}