"use client";
import { useState } from "react";
import {
  money,
  statuses,
  statusText,
  canTransition,
  type Order,
  type Status,
} from "@/lib/catalog";
import { words, errorText, api, type Lang } from "@/lib/shop-text";
import CasePreview from "./CasePreview";

function OrderEditor({
  order,
  locale,
  onSaved,
}: {
  order: Order;
  locale: Lang;
  onSaved: (status: Status, tracking: string) => void;
}) {
  const t = words[locale];
  const [status, setStatus] = useState(order.status);
  const [tracking, setTracking] = useState(order.tracking);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  return (
    <details className="shop-card">
      <summary className="dashboard-row">
        <b>
          {t.order} <bdi>{order.id.slice(0, 8)}</bdi>
        </b>
        <span>{order.address.name}</span>
        <span>{money(order.total, locale)}</span>
        <span className="status-pill">{statusText[locale][order.status]}</span>
      </summary>
      <p>
        {order.email} · {order.address.phone}
      </p>
      <p>
        {order.address.address}, {order.address.city}, {order.address.postal},{" "}
        {order.address.country}
      </p>
      {order.items.map((item) => (
        <article key={item.id} className="cart-row">
          <CasePreview design={item} small />
          <div>
            <strong>
              {item.model} · {t[item.material]} · {t[item.finish]} · ×
              {item.quantity}
            </strong>
            <p dir="ltr">
              Zoom {item.zoom} · X {item.x}% · Y {item.y}% · {item.color}
            </p>
            <a
              className="text-link"
              href={"/api/shop/images/" + item.imageId}
              download={item.imageId + ".webp"}
            >
              {t.download}
            </a>
          </div>
        </article>
      ))}
      <form
        className="shop-actions"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          try {
            await api("admin/" + order.id, "PATCH", { status, tracking });
            onSaved(status, tracking);
            setMessage(t.saved);
          } catch (e) {
            setMessage(errorText((e as Error).message, locale));
          } finally {
            setBusy(false);
          }
        }}
      >
        <label className="field">
          {t.status}
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as Status)}
          >
            {statuses
              .filter((s) => canTransition(order.status, s, order.payment))
              .map((s) => (
                <option key={s} value={s}>
                  {statusText[locale][s]}
                </option>
              ))}
          </select>
        </label>
        <label className="field">
          {t.tracking}
          <input
            value={tracking}
            onChange={(e) => setTracking(e.target.value)}
            maxLength={150}
            required={status === "shipped"}
          />
        </label>
        <button className="primary-btn" disabled={busy}>
          {t.update}
        </button>
      </form>
      {message && <p role="status">{message}</p>}
    </details>
  );
}
export default function Dashboard({
  initial,
  locale,
}: {
  initial: Order[];
  locale: Lang;
}) {
  const t = words[locale];
  const [orders, setOrders] = useState(initial);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("");
  const shown = orders.filter(
    (o) =>
      (!filter || o.status === filter) &&
      [o.id, o.address.name, o.email].some((v) =>
        v?.toLowerCase().includes(query.trim().toLowerCase()),
      ),
  );
  const revenue = orders
    .filter((o) =>
      ["paid", "production", "shipped", "delivered"].includes(o.status),
    )
    .reduce((sum, o) => sum + o.total, 0);
  return (
    <div className="shop-wrap">
      <h1 className="shop-title">{t.admin}</h1>
      <p className="shop-note">{t.adminNote}</p>
      <div className="dashboard-stats">
        {[
          [t.totalOrders, orders.length],
          [t.revenue, money(revenue, locale)],
          [t.awaiting, orders.filter((o) => o.status === "pending").length],
        ].map(([label, value]) => (
          <div key={label} className="shop-card">
            <span>{label}</span>
            <strong>{value}</strong>
          </div>
        ))}
      </div>
      <div className="shop-actions">
        <label className="field grow">
          {t.search}
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label className="field">
          {t.status}
          <select value={filter} onChange={(e) => setFilter(e.target.value)}>
            <option value="">{t.all}</option>
            {statuses.map((s) => (
              <option key={s} value={s}>
                {statusText[locale][s]}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="shop-stack">
        {shown.length ? (
          shown.map((o) => (
            <OrderEditor
              key={o.id}
              locale={locale}
              order={o}
              onSaved={(status, tracking) =>
                setOrders((current) =>
                  current.map((item) =>
                    item.id === o.id ? { ...item, status, tracking } : item,
                  ),
                )
              }
            />
          ))
        ) : (
          <p>{locale === "fa" ? "سفارشی پیدا نشد." : "No matching orders."}</p>
        )}
      </div>
    </div>
  );
}
