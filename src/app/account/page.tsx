import Link from "next/link";
import { getLocale } from "@/lib/locale";
import { requireUser } from "@/lib/server/pages";
import { words } from "@/lib/shop-text";
import { AccountActions } from "@/components/OrderActions";
export default async function Page() {
  const user = await requireUser("/account");
  const locale = await getLocale();
  const t = words[locale];
  return (
    <div className="shop-wrap max-w-2xl">
      <h1 className="shop-title">{t.account}</h1>
      <div className="shop-stack">
        <section className="shop-card">
          <h2>{user.name}</h2>
          <p>
            <bdi>{user.email}</bdi>
          </p>
          <Link className="text-link" href="/orders">
            {t.orders}
          </Link>
        </section>
        <AccountActions locale={locale} />
      </div>
    </div>
  );
}
