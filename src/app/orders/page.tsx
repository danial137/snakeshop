import Link from "next/link";
import { money, statusText } from "@/lib/catalog";
import { getLocale } from "@/lib/locale";
import { requireUser } from "@/lib/server/pages";
import { db } from "@/lib/server/db";
import { parseOrder } from "@/lib/server/orders";
import { words } from "@/lib/shop-text";
export default async function Page() {
  const user = await requireUser("/orders");
  const locale = await getLocale();
  const t = words[locale];
  const result = await (
    await db()
  ).execute({
    sql: "SELECT * FROM orders WHERE user_id=? ORDER BY created_at DESC",
    args: [user.id],
  });
  return (
    <div className="shop-wrap">
      <h1 className="shop-title">{t.orders}</h1>
      <div className="shop-stack">
        {result.rows.length ? (
          result.rows.map(parseOrder).map((order) => (
            <Link
              key={order.id}
              href={"/orders/" + order.id}
              className="shop-card dashboard-row"
            >
              <b>
                {t.order} <bdi>{order.id.slice(0, 8)}</bdi>
              </b>
              <span>{order.createdAt.slice(0, 10)}</span>
              <span>{money(order.total, locale)}</span>
              <span className="status-pill">
                {statusText[locale][order.status]}
              </span>
            </Link>
          ))
        ) : (
          <div className="shop-card">
            <p>{t.noOrders}</p>
            <Link className="primary-btn" href="/configure/upload">
              {t.design}
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
