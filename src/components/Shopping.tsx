"use client";
import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { money, totals, type CartItem } from "@/lib/catalog";
import { api, errorText, words, type Lang } from "@/lib/shop-text";
import CasePreview from "./CasePreview";

export function Summary({
  items,
  locale,
}: {
  items: CartItem[];
  locale: Lang;
}) {
  const t = words[locale];
  const { subtotal, shipping, total } = totals(items);
  return (
    <dl className="shop-summary">
      <div>
        <dt>{t.subtotal}</dt>
        <dd>{money(subtotal, locale)}</dd>
      </div>
      <div>
        <dt>{t.shipping}</dt>
        <dd>{shipping ? money(shipping, locale) : t.free}</dd>
      </div>
      <div>
        <dt>{t.total}</dt>
        <dd>{money(total, locale)}</dd>
      </div>
    </dl>
  );
}

export default function Shopping({
  initial,
  locale,
  checkout = false,
  stripe = false,
  name = "",
}: {
  initial: CartItem[];
  locale: Lang;
  checkout?: boolean;
  stripe?: boolean;
  name?: string;
}) {
  const t = words[locale];
  const [items, setItems] = useState(initial);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const checkoutKey = useRef("");
  const router = useRouter();
  async function remove(id: string) {
    setBusy(true);
    setError("");
    try {
      const result = await api("cart/" + id, "DELETE");
      setItems(result.items);
    } catch (e) {
      setError(errorText((e as Error).message, locale));
    } finally {
      setBusy(false);
    }
  }
  async function submit(form: HTMLFormElement) {
    setBusy(true);
    setError("");
    checkoutKey.current ||= crypto.randomUUID();
    try {
      const { order } = await api("orders", "POST", {
        address: Object.fromEntries(new FormData(form)),
        key: checkoutKey.current,
      });
      router.push("/orders/" + order.id);
    } catch (e) {
      setError(errorText((e as Error).message, locale));
      setBusy(false);
    }
  }
  return (
    <div className="shop-wrap">
      <h1 className="shop-title">{checkout ? t.checkout : t.cart}</h1>
      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}
      {!items.length ? (
        <div className="shop-card">
          <p>{t.empty}</p>
          <Link className="primary-btn" href="/configure/upload">
            {t.design}
          </Link>
        </div>
      ) : (
        <div className="studio-grid">
          {checkout ? (
            <form
              className="shop-card"
              onSubmit={(e) => {
                e.preventDefault();
                void submit(e.currentTarget);
              }}
            >
              <h2>{t.details}</h2>
              {(
                [
                  { key: "name", max: 100, min: 2, auto: "name" },
                  { key: "phone", max: 30, min: 6, auto: "tel" },
                  { key: "address", max: 300, min: 5, auto: "street-address" },
                  { key: "city", max: 100, min: 2, auto: "address-level2" },
                  { key: "postal", max: 20, min: 2, auto: "postal-code" },
                  { key: "country", max: 80, min: 2, auto: "country-name" },
                ] as const
              ).map((f) => (
                <label key={f.key} className="field">
                  {t[f.key]}
                  <input
                    name={f.key}
                    minLength={f.min}
                    maxLength={f.max}
                    autoComplete={f.auto}
                    type={f.key === "phone" ? "tel" : "text"}
                    defaultValue={f.key === "name" ? name : undefined}
                    required
                  />
                </label>
              ))}
              <label className="check-label">
                <input type="checkbox" required />
                <Link href="/policies/terms">{t.terms}</Link>
              </label>
              <p className="shop-note">{stripe ? t.stripe : t.manual}</p>
              <button className="primary-btn" disabled={busy}>
                {busy ? t.working : t.placeOrder}
              </button>
              <Link className="text-link" href="/cart">
                {t.back}
              </Link>
            </form>
          ) : (
            <div className="shop-stack">
              {items.map((item) => (
                <article className="shop-card cart-row" key={item.id}>
                  <CasePreview design={item} small />
                  <div className="grow">
                    <h2>{item.model}</h2>
                    <p>
                      {t[item.material]} · {t[item.finish]} · {t.quantity}{" "}
                      {item.quantity}
                    </p>
                    <strong>
                      {money(item.unitPrice * item.quantity, locale)}
                    </strong>
                    <div className="shop-actions">
                      <Link
                        href={"/configure/upload?edit=" + item.id}
                        className="text-link"
                      >
                        {t.edit}
                      </Link>
                      <button
                        type="button"
                        className="text-link"
                        disabled={busy}
                        onClick={() => remove(item.id)}
                      >
                        {t.remove}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
          <aside className="shop-card self-start">
            <h2>{t.summary}</h2>
            <Summary items={items} locale={locale} />
            <p className="shop-note">{t.shippingNote}</p>
            {!checkout && (
              <Link className="primary-btn" href="/checkout">
                {t.checkout}
              </Link>
            )}
          </aside>
        </div>
      )}
    </div>
  );
}
