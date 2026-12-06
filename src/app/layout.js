import localFont from "next/font/local";
import "./globals.css";
import AuthProvider from "@/components/AuthProvider";
import { CartProvider } from "@/context/CartContext";
import { WishlistProvider } from "@/context/WishlistContext";
import { ThemeProvider } from "@/components/ThemeProvider";
import { connectToDatabase } from "@/lib/mongodb";
import Setting from "@/models/Setting";
import OnlineSupportWidget from "@/components/OnlineSupportWidget";
import IdleLogoutGuard from "@/components/IdleLogoutGuard";

const vazirmatn = localFont({
  src: "../fonts/Vazirmatn.woff2",
  display: "swap",
  weight: "100 900",
});

export async function generateMetadata() {
  try {
    await connectToDatabase();
    const setting = await Setting.findOne({}).lean();
    const siteName = setting?.siteName || "KasraShop";
    const siteDescription =
      setting?.siteDescription ||
      "فروشگاه اینترنتی مدرن و منعطف با ارسال سریع و ضمانت اصالت کالا";

    return {
      title: {
        default: `${siteName} - فروشگاه اینترنتی`,
        template: `%s | ${siteName}`,
      },
      description: siteDescription,
    };
  } catch {
    return {
      title: {
        default: "KasraShop - فروشگاه اینترنتی",
        template: "%s | KasraShop",
      },
      description: "پلتفرم فروشگاهی مدرن و منعطف",
    };
  }
}

export default function RootLayout({ children }) {
  return (
    <html lang="fa" dir="rtl" suppressHydrationWarning>
      <body
        className={`${vazirmatn.className} antialiased bg-gray-50 text-gray-800 dark:bg-slate-950 dark:text-slate-100 transition-colors duration-300`}
      >
        <ThemeProvider>
          <AuthProvider>
            <WishlistProvider>
              <CartProvider>
                {children}
                <IdleLogoutGuard timeoutMinutes={30} />
                <OnlineSupportWidget />
              </CartProvider>
            </WishlistProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}