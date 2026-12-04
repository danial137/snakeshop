import Link from "next/link";
import { ShoppingBag } from "lucide-react";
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
      <nav className="shop-navigation">
        <Link href="/" className="shop-brand">
          Snake<span>Shop</span>
        </Link>
        <div className="shop-nav-links">
          <Link className="nav-design" href="/configure/upload">
            {t.design}
          </Link>
          {user?.role === "admin" && <Link href="/dashboard">{t.admin}</Link>}
          <Link href={user ? "/account" : "/login"}>
            {user ? t.account : t.signIn}
          </Link>
          <Link href="/cart" aria-label={t.cart} title={t.cart}>
            <ShoppingBag size={20} />
          </Link>
          <LangToggle locale={locale} label={nav.lang} />
          <ThemeToggle label={nav.theme} />
        </div>
      </nav>
    </header>
  );
}
