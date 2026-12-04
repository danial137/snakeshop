import Link from "next/link";
import { ShoppingBag } from "lucide-react";
import NavigationMenu from "./NavigationMenu";
import ThemeToggle from "./ThemeToggle";
import LangToggle from "./LangToggle";
import { getLocale } from "@/lib/locale";
import { dictionaries } from "@/lib/dictionaries";
import { currentUser } from "@/lib/server/auth";
import { words } from "@/lib/shop-text";

export default async function Navbar() {
  const [locale, user] = await Promise.all([getLocale(), currentUser()]);
  const { nav } = dictionaries[locale];
  const t = words[locale];
  return (
    <header className="shop-header">
      <nav
        className="shop-navigation"
        aria-label={locale === "fa" ? "ناوبری اصلی" : "Main navigation"}
      >
        <Link href="/" className="shop-brand">
          Snake<span>Shop</span>
        </Link>
        <NavigationMenu
          openLabel={locale === "fa" ? "باز کردن منو" : "Open menu"}
          closeLabel={locale === "fa" ? "بستن منو" : "Close menu"}
        >
          <Link href="/configure/upload">{t.design}</Link>
          {user && <Link href="/orders">{t.orders}</Link>}
          {user?.role === "admin" && <Link href="/dashboard">{t.admin}</Link>}
          <Link href={user ? "/account" : "/login"}>
            {user ? t.account : t.signIn}
          </Link>
          <Link href="/cart" aria-label={t.cart} title={t.cart}>
            <ShoppingBag size={20} aria-hidden="true" />
            <span className="nav-mobile-label">{t.cart}</span>
          </Link>
          <div className="nav-preferences">
            <LangToggle locale={locale} label={nav.lang} />
            <ThemeToggle label={nav.theme} />
          </div>
        </NavigationMenu>
      </nav>
    </header>
  );
}
