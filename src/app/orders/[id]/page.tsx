import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale } from "@/lib/locale";
import { requireUser } from "@/lib/server/pages";
import { db } from "@/lib/server/db";
import { parseOrder } from "@/lib/server/orders";
import { words } from "@/lib/shop-text";
import { money, statusText } from "@/lib/catalog";
import CasePreview from "@/components/CasePreview";
import { OrderActions } from "@/components/OrderActions";
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ payment?: string }>;
}) {
  const { id } = await params;
  const user = await requireUser("/orders/" + id);
  const locale = await getLocale();
  const t = words[locale];
  const r = await (
    await db()
  ).execute({
    sql: "SELECT * FROM orders WHERE id=? AND user_id=?",
    args: [id, user.id],
  });
  if (!r.rows[0]) notFound();
  const order = parseOrder(r.rows[0]);
  const { payment } = await searchParams;
  return (
    <div className="shop-wrap">
      <Link className="text-link" href="/orders">
        ← {t.orders}
      </Link>
      <h1 className="shop-title">
        {t.order} <bdi>{id.slice(0, 8)}</bdi>
      </h1>
      <p className="status-pill w-fit">{statusText[locale][order.status]}</p>
      {order.status === "pending" && (
        <p className="shop-note">
          {payment === "returned"
            ? t.paymentReturned
            : payment === "cancelled"
              ? t.paymentCancelled
              : order.payment === "manual"
                ? t.manual
                : t.paymentPending}
        </p>
      )}
      <div className="studio-grid">
        <div className="shop-stack">
          {order.items.map((i) => (
            <article key={i.id} className="shop-card cart-row">
              <CasePreview design={i} small />
              <div>
                <h2>{i.model}</h2>
                <p>
                  {t[i.material]} · {t[i.finish]} · ×{i.quantity}
                </p>
                <strong>{money(i.unitPrice * i.quantity, locale)}</strong>
              </div>
            </article>
          ))}
        </div>
        <aside className="shop-card">
          <h2>{t.details}</h2>
          <p>{order.address.name}</p>
          <p>
            {order.address.address}, {order.address.city},{" "}
            {order.address.postal}, {order.address.country}
          </p>
          <bdi>{order.address.phone}</bdi>
          {order.tracking && (
            <p>
              {t.tracking}: <bdi>{order.tracking}</bdi>
            </p>
          )}
          <dl className="shop-summary">
            <div>
              <dt>{t.subtotal}</dt>
              <dd>{money(order.subtotal, locale)}</dd>
            </div>
            <div>
              <dt>{t.shipping}</dt>
              <dd>{order.shipping ? money(order.shipping, locale) : t.free}</dd>
            </div>
            <div>
              <dt>{t.total}</dt>
              <dd>{money(order.total, locale)}</dd>
            </div>
          </dl>
          <OrderActions
            id={id}
            payable={order.status === "pending" && order.payment === "stripe"}
            locale={locale}
          />
        </aside>
      </div>
    </div>
  );
}
