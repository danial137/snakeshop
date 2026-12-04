import "./globals.css";
import "@fontsource/vazirmatn/400.css";
import "@fontsource/vazirmatn/600.css";
import "@fontsource/vazirmatn/700.css";
import type { Metadata } from "next";
import ThemeProvider from "@/components/ThemeProvider";
import { getLocale } from "@/lib/locale";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";

export const metadata: Metadata = { title: "SnakeShop | Custom Phone Cases", description: "Design a phone case with your own photo, preview it and track your order." };

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const locale = await getLocale();

  return (
    <html
      lang={locale}
      dir={locale === "fa" ? "rtl" : "ltr"}
      suppressHydrationWarning
    >
      <body
        className={`${locale === "fa" ? "font-fa" : ""} bg-white text-gray-900 dark:bg-zinc-950 dark:text-zinc-100`}
      >
        <ThemeProvider>
          <Navbar />
          <main className="flex flex-col min-h-[calc(100vh-3.5rem-1px)]">
            <div className="flex-1 flex flex-col h-full"> {children}</div>
            <Footer />
          </main>
        </ThemeProvider>
      </body>
    </html>
  );
}
