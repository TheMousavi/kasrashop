import Link from "next/link";
import { connectToDatabase } from "@/lib/mongodb";
import Setting from "@/models/Setting";
import Category from "@/models/Category";
import Product from "@/models/Product";
import ProductCard from "@/components/ProductCard";
import AnnouncementSlider from "@/components/AnnouncementSlider";
import ScrollReveal from "@/components/ScrollReveal";
import HomeInteractiveExtras from "@/components/HomeInteractiveExtras";

export const revalidate = 30;

const SAMPLE_BRANDS = [
  { name: "SAMSUNG", subtitle: "تکنولوژی و دیجیتال" },
  { name: "APPLE", subtitle: "محصولات هوشمند" },
  { name: "SONY", subtitle: "صوتی و تصویری" },
  { name: "XIAOMI", subtitle: "گجت و خانه هوشمند" },
  { name: "ASUS", subtitle: "لپ‌تاپ و سخت‌افزار" },
  { name: "ANKER", subtitle: "لوازم جانبی اورجینال" },
];

const SAMPLE_TESTIMONIALS = [
  {
    name: "امیرحسین رضایی",
    role: "خریدار تاییدشده",
    rating: 5,
    text: "بسته‌بندی بسیار ایمن و ارسال فوق‌العاده سریع بود. مشخصات فنی درج‌شده در سایت کاملاً با محصول تحویلی مطابقت داشت.",
  },
  {
    name: "سارا محمدی",
    role: "خریدار تاییدشده",
    rating: 5,
    text: "استفاده از کد تخفیف جشنواره خیلی راحت بود و پشتیبانی قبل از خرید با حوصله راهنمایی کردند تا بهترین مدل را انتخاب کنم.",
  },
  {
    name: "مهدی کریمی",
    role: "خریدار تاییدشده",
    rating: 5,
    text: "رابط کاربری روان، سرعت بالای سایت و اطلاع‌رسانی دقیق مراحل ارسال سفارش باعث شد تجربه خرید بسیار خوبی داشته باشم.",
  },
];

function serializeProduct(product) {
  return {
    _id: product._id.toString(),
    title: product.title,
    slug: product.slug,
    price: product.price,
    discountPrice: product.discountPrice || 0,
    stock: product.stock,
    soldCount: product.soldCount || 0,
    images: product.images || [],
    isFeatured: Boolean(product.isFeatured),
    category: product.category
      ? {
          _id: product.category._id.toString(),
          name: product.category.name,
          slug: product.category.slug,
        }
      : null,
  };
}

export default async function StoreHomePage() {
  await connectToDatabase();

  const [
    setting,
    categories,
    discountedProductsRaw,
    featuredProductsRaw,
    bestsellingProductsRaw,
    newestProductsRaw,
    totalProductsCount,
  ] = await Promise.all([
    Setting.findOne({}).lean(),
    Category.find({ isActive: true }).sort({ name: 1 }).limit(10).lean(),
    Product.find({
      isActive: true,
      stock: { $gt: 0 },
      discountPrice: { $gt: 0 },
      $expr: { $lt: ["$discountPrice", "$price"] },
    })
      .populate("category", "name slug")
      .sort({ updatedAt: -1 })
      .limit(4)
      .lean(),
    Product.find({ isActive: true, isFeatured: true })
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Product.find({ isActive: true, soldCount: { $gt: 0 } })
      .populate("category", "name slug")
      .sort({ soldCount: -1, createdAt: -1 })
      .limit(4)
      .lean(),
    Product.find({ isActive: true })
      .populate("category", "name slug")
      .sort({ createdAt: -1 })
      .limit(8)
      .lean(),
    Product.countDocuments({ isActive: true }),
  ]);

  const siteName = setting?.siteName || "KasraShop";
  const heroTitle =
    setting?.heroTitle ||
    setting?.bannerTitle ||
    "تجربه خریدی هوشمند، سریع و مطمئن";
  const heroSubtitle =
    setting?.heroSubtitle ||
    setting?.bannerSubtitle ||
    setting?.siteDescription ||
    "جدیدترین کالاهای منتخب با ضمانت اصالت، بررسی تخصصی و ارسال سریع به سراسر کشور.";
  const heroButtonText = setting?.heroButtonText || "مشاهده همه محصولات";
  const heroButtonLink = setting?.heroButtonLink || "/products";
  const heroImage = setting?.heroImage || setting?.bannerImage || "";

  const announcementSlides = Array.isArray(setting?.announcements)
    ? setting.announcements
        .filter((item) => item.isActive !== false)
        .map((item) => ({
          _id: item._id.toString(),
          badge: item.badge || "",
          date: item.date || "",
          title: item.title,
          description: item.description || "",
          buttonText: item.buttonText || "مشاهده",
          buttonLink: item.buttonLink || "/products",
          theme: item.theme || "blue",
        }))
    : undefined;

  const discountedProducts = discountedProductsRaw.map(serializeProduct);
  const featuredProducts = featuredProductsRaw.map(serializeProduct);
  const bestsellingProducts = bestsellingProductsRaw.map(serializeProduct);
  const newestProducts = newestProductsRaw.map(serializeProduct);

  return (
    <div dir="rtl" className="w-full space-y-12 pb-10 text-start">
      {/* ۱. اسلایدر اطلاعیه‌ها و اخبار مهم سایت */}
      <ScrollReveal direction="down">
        <AnnouncementSlider slides={announcementSlides} />
      </ScrollReveal>

      {/* ۲. بخش Hero (بنر اصلی مدرن، جستجوی سریع و آمار فروشگاه) */}
      <ScrollReveal delay={80}>
        <section className="relative overflow-hidden rounded-3xl bg-white dark:bg-slate-900 border border-gray-100 dark:border-slate-800 shadow-sm p-7 md:p-12 transition-colors">
          <div className="pointer-events-none absolute -top-24 -start-24 h-72 w-72 rounded-full bg-blue-500/10 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 end-10 h-72 w-72 rounded-full bg-indigo-500/10 blur-3xl" />

          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div
              className={`${
                heroImage ? "lg:col-span-7" : "lg:col-span-10 mx-auto text-center"
              } space-y-6`}
            >
              <div
                className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-100 dark:border-blue-900 text-xs font-bold text-blue-700 dark:text-blue-300 ${
                  !heroImage ? "mx-auto" : ""
                }`}
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                <span>ویترین آنلاین {siteName}</span>
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-extrabold leading-snug tracking-tight text-gray-900 dark:text-white">
                {heroTitle}
              </h1>

              <p className="text-sm sm:text-base text-gray-600 dark:text-slate-300 leading-relaxed max-w-2xl">
                {heroSubtitle}
              </p>

              {/* باکس جستجوی سریع */}
              <form
                action="/products"
                method="GET"
                className={`flex flex-col sm:flex-row gap-2.5 max-w-xl ${
                  !heroImage ? "mx-auto" : ""
                }`}
              >
                <input
                  type="text"
                  name="q"
                  placeholder="نام کالا، برند یا دسته‌بندی مورد نظر را جستجو کنید..."
                  className="flex-1 px-4 py-3.5 rounded-2xl bg-gray-50 dark:bg-slate-800 border border-gray-200 dark:border-slate-700 text-gray-800 dark:text-white placeholder-gray-400 text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <button
                  type="submit"
                  className="px-6 py-3.5 rounded-2xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm transition cursor-pointer shrink-0 shadow-xs"
                >
                  جستجوی کالا
                </button>
              </form>

              {/* دکمه‌های اقدام و آمار کوتاه */}
              <div
                className={`flex flex-wrap items-center gap-4 pt-1 ${
                  !heroImage ? "justify-center" : ""
                }`}
              >
                <Link
                  href={heroButtonLink}
                  className="px-5 py-2.5 rounded-xl bg-slate-900 dark:bg-white text-white dark:text-slate-900 hover:opacity-90 font-bold text-xs sm:text-sm transition"
                >
                  {heroButtonText}
                </Link>

                {discountedProducts.length > 0 && (
                  <a
                    href="#special-offers"
                    className="px-5 py-2.5 rounded-xl bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-600 dark:text-blue-300 font-bold text-xs sm:text-sm transition"
                  >
                    مشاهده تخفیف‌های ویژه ↓
                  </a>
                )}

                <div className="flex items-center gap-4 text-xs text-gray-500 dark:text-slate-400 border-s border-gray-200 dark:border-slate-700 ps-4">
                  <span>
                    <strong className="text-gray-900 dark:text-white">
                      {totalProductsCount.toLocaleString("fa-IR")}+
                    </strong>{" "}
                    کالای فعال
                  </span>
                  <span>
                    <strong className="text-gray-900 dark:text-white">۹۸٪</strong>{" "}
                    رضایت خریداران
                  </span>
                </div>
              </div>
            </div>

            {heroImage && (
              <div className="lg:col-span-5 flex justify-center">
                <div className="relative w-full max-w-md overflow-hidden rounded-2xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-800 p-2 shadow-lg">
                  <img
                    src={heroImage}
                    alt={heroTitle}
                    className="w-full h-64 sm:h-72 object-cover rounded-xl"
                  />
                </div>
              </div>
            )}
          </div>
        </section>
      </ScrollReveal>

      {/* ۳. نوار اعتماد و مزایای خرید */}
      <ScrollReveal>
        <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            {
              title: "ارسال سریع سراسری",
              desc: "تحویل اکسپرس به تمام شهرها",
              color:
                "bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400",
              icon: "M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.09-1.124a17.902 17.902 0 00-3.213-9.193 2.056 2.056 0 00-1.58-.86H14.25M16.5 18.75h-2.25m0-11.177v-.958c0-.568-.422-1.048-.987-1.106a48.554 48.554 0 00-10.026 0 1.106 1.106 0 00-.987 1.106v7.635m12-6.677v6.677m0 4.5v-4.5m0 0h-12",
            },
            {
              title: "ضمانت اصالت کالا",
              desc: "تضمین کیفیت و سلامت فیزیکی",
              color:
                "bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400",
              icon: "M9 12.75L11.25 15 15 9.75M21 12c0 1.268-.63 2.39-1.593 3.068a3.745 3.745 0 01-1.043 3.296 3.745 3.745 0 01-3.296 1.043A3.745 3.745 0 0112 21c-1.268 0-2.39-.63-3.068-1.593a3.746 3.746 0 01-3.296-1.043 3.745 3.745 0 01-1.043-3.296A3.745 3.745 0 013 12c0-1.268.63-2.39 1.593-3.068a3.745 3.745 0 011.043-3.296 3.746 3.746 0 013.296-1.043A3.746 3.746 0 0112 3c1.268 0 2.39.63 3.068 1.593a3.746 3.746 0 013.296 1.043 3.746 3.746 0 011.043 3.296A3.745 3.745 0 0121 12z",
            },
            {
              title: "قیمت‌گذاری شفاف",
              desc: "تخفیف‌های دوره‌ای و کد هدیه",
              color:
                "bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400",
              icon: "M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z",
            },
            {
              title: "پشتیبانی و مشاوره",
              desc: "پاسخ‌گویی سریع پیش و پس از خرید",
              color:
                "bg-purple-50 dark:bg-purple-950/60 text-purple-600 dark:text-purple-400",
              icon: "M20.25 8.511c.884.284 1.5 1.128 1.5 2.097v4.286c0 1.136-.847 2.1-1.98 2.193-.34.027-.68.052-1.02.072v3.091l-3-3c-1.354 0-2.694-.055-4.02-.163a2.115 2.115 0 01-.825-.242m9.345-8.334a2.126 2.126 0 00-.476-.095 48.64 48.64 0 00-8.048 0c-1.131.094-1.976 1.057-1.976 2.192v4.286c0 .837.46 1.58 1.155 1.951m9.345-8.334V6.637c0-1.621-1.152-3.026-2.76-3.235A48.455 48.455 0 0011.25 3c-2.115 0-4.198.137-6.24.402-1.608.209-2.76 1.614-2.76 3.235v6.226c0 1.621 1.152 3.026 2.76 3.235.577.075 1.157.14 1.74.194V21l4.155-4.155",
            },
          ].map((item, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 p-4 sm:p-5 rounded-2xl border border-gray-100 dark:border-slate-800 shadow-xs flex items-center gap-3.5 transition-colors"
            >
              <div
                className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 ${item.color}`}
              >
                <svg
                  className="w-6 h-6"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.8}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d={item.icon}
                  />
                </svg>
              </div>
              <div>
                <h2 className="font-bold text-xs sm:text-sm text-gray-800 dark:text-white">
                  {item.title}
                </h2>
                <p className="text-[11px] text-gray-500 dark:text-slate-400 mt-0.5">
                  {item.desc}
                </p>
              </div>
            </div>
          ))}
        </section>
      </ScrollReveal>

      {/* ۴. دسته‌بندی‌های فروشگاه */}
      {categories.length > 0 && (
        <ScrollReveal>
          <section className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-6 transition-colors">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg md:text-xl font-extrabold text-gray-800 dark:text-white">
                  خرید بر اساس دسته‌بندی
                </h2>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                  گروه کالایی مورد نظر خود را برای دسترسی سریع‌تر انتخاب کنید
                </p>
              </div>
              <Link
                href="/products"
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                همه دسته‌ها ←
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-4">
              {categories.map((cat) => (
                <Link
                  key={cat._id.toString()}
                  href={`/products?category=${cat.slug}`}
                  className="group flex flex-col items-center text-center p-4 rounded-2xl border border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/60 hover:bg-blue-50/60 dark:hover:bg-slate-800 hover:border-blue-200 dark:hover:border-blue-800 transition"
                >
                  <div className="w-16 h-16 rounded-2xl overflow-hidden bg-white dark:bg-slate-900 border border-gray-200/80 dark:border-slate-700 shadow-xs flex items-center justify-center mb-3 group-hover:scale-105 transition">
                    {cat.image ? (
                      <img
                        src={cat.image}
                        alt={cat.name}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-xl font-extrabold text-blue-600 dark:text-blue-400">
                        {cat.name.charAt(0)}
                      </span>
                    )}
                  </div>
                  <span className="font-bold text-xs sm:text-sm text-gray-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 transition">
                    {cat.name}
                  </span>
                </Link>
              ))}
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* ۵. پیشنهادهای شگفت‌انگیز (هم‌رنگ تم اصلی سایت + اسکرول افقی در موبایل) */}
      {discountedProducts.length > 0 && (
        <ScrollReveal>
          <section
            id="special-offers"
            className="relative overflow-hidden rounded-3xl bg-gradient-to-l from-blue-600 via-blue-700 to-indigo-900 dark:from-blue-950 dark:via-indigo-950 dark:to-slate-900 border border-blue-500/25 p-5 sm:p-6 md:p-8 shadow-md space-y-6"
          >
            <div className="pointer-events-none absolute -top-24 -right-24 h-64 w-64 rounded-full bg-blue-400/15 blur-3xl" />

            <div className="relative flex flex-wrap items-center justify-between gap-4 text-white">
              <div className="flex items-center gap-3">
                <span className="px-3 py-1 rounded-xl bg-white/15 border border-white/15 text-xs font-extrabold">
                  ٪ فروش ویژه
                </span>
                <div>
                  <h2 className="text-lg md:text-xl font-extrabold">
                    پیشنهادهای شگفت‌انگیز امروز
                  </h2>
                  <p className="text-xs text-blue-100 mt-0.5">
                    کالاهای منتخب با تخفیف ویژه و موجودی محدود
                  </p>
                </div>
              </div>

              <Link
                href="/products?available=true"
                className="px-4 py-2 rounded-xl bg-white text-blue-700 hover:bg-blue-50 text-xs font-bold transition shrink-0"
              >
                مشاهده همه کالاهای موجود ←
              </Link>
            </div>

            {/* اسکرول افقی در موبایل و گرید در تبلت و دسکتاپ */}
            <div className="relative flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-1 sm:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {discountedProducts.map((product) => (
                <div
                  key={product._id}
                  className="min-w-[230px] max-w-[260px] sm:max-w-none sm:min-w-0 snap-start shrink-0 sm:shrink"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* ۶. محصولات ویژه فروشگاه */}
      {featuredProducts.length > 0 && (
        <ScrollReveal>
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg md:text-xl font-extrabold text-gray-800 dark:text-white">
                  محصولات ویژه {siteName}
                </h2>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                  برگزیده‌ترین کالاها با بالاترین ارزش خرید
                </p>
              </div>
              <Link
                href="/products"
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                مشاهده همه محصولات ←
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {featuredProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* ۷. بنرهای تبلیغاتی دوگانه میانی */}
      <ScrollReveal>
        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <Link
            href="/products?sort=bestselling"
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-l from-indigo-600 to-blue-600 p-7 text-white shadow-sm flex items-center justify-between"
          >
            <div className="space-y-2 relative z-10">
              <span className="inline-block text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/20">
                انتخاب مشتریان
              </span>
              <h3 className="text-lg sm:text-xl font-extrabold">
                پرفروش‌ترین کالاهای فروشگاه
              </h3>
              <p className="text-xs text-blue-100">
                محبوب‌ترین محصولاتی که بیشترین رضایت خریداران را داشته‌اند
              </p>
              <span className="inline-block pt-2 text-xs font-bold underline underline-offset-4">
                مشاهده لیست پرفروش‌ها ←
              </span>
            </div>
            <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-white/15 items-center justify-center text-3xl shrink-0">
              ★
            </div>
          </Link>

          <Link
            href="/products?sort=cheapest&available=true"
            className="group relative overflow-hidden rounded-3xl bg-gradient-to-l from-emerald-600 to-teal-600 p-7 text-white shadow-sm flex items-center justify-between"
          >
            <div className="space-y-2 relative z-10">
              <span className="inline-block text-[11px] font-bold px-2.5 py-1 rounded-lg bg-white/20">
                خرید اقتصادی
              </span>
              <h3 className="text-lg sm:text-xl font-extrabold">
                به‌صرفه‌ترین کالاهای موجود
              </h3>
              <p className="text-xs text-emerald-100">
                مقایسه قیمت‌ها و انتخاب اقتصادی‌ترین گزینه‌های آماده ارسال
              </p>
              <span className="inline-block pt-2 text-xs font-bold underline underline-offset-4">
                مشاهده کالاهای اقتصادی ←
              </span>
            </div>
            <div className="hidden sm:flex w-16 h-16 rounded-2xl bg-white/15 items-center justify-center text-3xl shrink-0">
              %
            </div>
          </Link>
        </section>
      </ScrollReveal>

      {/* ۸. پرفروش‌ترین محصولات */}
      {bestsellingProducts.length > 0 && (
        <ScrollReveal>
          <section className="space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-lg md:text-xl font-extrabold text-gray-800 dark:text-white">
                  پرفروش‌ترین‌های اخیر
                </h2>
                <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                  محصولاتی که بیشترین آمار سفارش را ثبت کرده‌اند
                </p>
              </div>
              <Link
                href="/products?sort=bestselling"
                className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                مشاهده همه ←
              </Link>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {bestsellingProducts.map((product) => (
                <ProductCard key={product._id} product={product} />
              ))}
            </div>
          </section>
        </ScrollReveal>
      )}

      {/* ۹. جدیدترین محصولات فروشگاه (اسکرول افقی در موبایل) */}
      <ScrollReveal>
        <section className="space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg md:text-xl font-extrabold text-gray-800 dark:text-white">
                جدیدترین محصولات
              </h2>
              <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">
                تازه‌ترین کالاهای اضافه‌شده به ویترین فروشگاه
              </p>
            </div>
            <Link
              href="/products?sort=newest"
              className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
            >
              مشاهده آرشیو کامل ←
            </Link>
          </div>

          {newestProducts.length === 0 ? (
            <div className="bg-white dark:bg-slate-900 p-12 rounded-3xl border border-gray-100 dark:border-slate-800 text-center space-y-3">
              <p className="text-sm text-gray-500 dark:text-slate-400">
                هنوز محصولی در فروشگاه ثبت نشده است.
              </p>
              <Link
                href="/admin/products"
                className="inline-block text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline"
              >
                افزودن اولین محصول از پنل مدیریت ←
              </Link>
            </div>
          ) : (
            <div className="flex sm:grid sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-6 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pb-1 sm:pb-0 [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
              {newestProducts.map((product) => (
                <div
                  key={product._id}
                  className="min-w-[230px] max-w-[260px] sm:max-w-none sm:min-w-0 snap-start shrink-0 sm:shrink"
                >
                  <ProductCard product={product} />
                </div>
              ))}
            </div>
          )}
        </section>
      </ScrollReveal>

      {/* ۱۰. برندهای منتخب و دیدگاه‌های برگزیده مشتریان */}
      <ScrollReveal>
        <section className="space-y-8">
          {/* برندهای همکار */}
          <div className="bg-white dark:bg-slate-900 p-6 md:p-8 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-5">
            <div className="flex items-center justify-between">
              <h2 className="text-base md:text-lg font-extrabold text-gray-800 dark:text-white">
                برندهای منتخب و پرطرفدار
              </h2>
              <span className="text-xs text-gray-400 dark:text-slate-500">
                عرضه مستقیم با ضمانت اصالت
              </span>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3.5">
              {SAMPLE_BRANDS.map((brand, idx) => (
                <Link
                  key={idx}
                  href={`/products?q=${encodeURIComponent(brand.name)}`}
                  className="p-4 rounded-2xl border border-gray-100 dark:border-slate-800 bg-gray-50/70 dark:bg-slate-800/50 hover:border-blue-300 dark:hover:border-blue-700 text-center transition group"
                >
                  <div className="font-mono font-extrabold text-sm text-gray-800 dark:text-slate-100 group-hover:text-blue-600 dark:group-hover:text-blue-400 tracking-wider">
                    {brand.name}
                  </div>
                  <div className="text-[11px] text-gray-400 dark:text-slate-400 mt-1">
                    {brand.subtitle}
                  </div>
                </Link>
              ))}
            </div>
          </div>

          {/* نظرات خریداران */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {SAMPLE_TESTIMONIALS.map((item, idx) => (
              <div
                key={idx}
                className="bg-white dark:bg-slate-900 p-6 rounded-3xl border border-gray-100 dark:border-slate-800 shadow-xs space-y-3"
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-bold text-sm text-gray-800 dark:text-white">
                      {item.name}
                    </div>
                    <span className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                      ✓ {item.role}
                    </span>
                  </div>
                  <span className="text-amber-400 text-sm">
                    {"★".repeat(item.rating)}
                  </span>
                </div>
                <p className="text-xs text-gray-600 dark:text-slate-300 leading-6">
                  «{item.text}»
                </p>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal>

      {/* ۱۱. سوالات متداول و عضویت در خبرنامه */}
      <ScrollReveal>
        <HomeInteractiveExtras />
      </ScrollReveal>
    </div>
  );
}