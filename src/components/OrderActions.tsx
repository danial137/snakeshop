"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api, errorText, words, type Lang } from "@/lib/shop-text";

export function OrderActions({
  id,
  payable,
  locale,
}: {
  id: string;
  payable: boolean;
  locale: Lang;
}) {
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  const t = words[locale];
  return (
    <>
      <div className="shop-actions">
        {payable && (
          <button
            className="primary-btn"
            disabled={busy}
            onClick={async () => {
              setBusy(true);
              setError("");
              try {
                location.assign(
                  (await api("orders/" + id + "/pay", "POST")).url,
                );
              } catch (e) {
                setError(errorText((e as Error).message, locale));
                setBusy(false);
              }
            }}
          >
            {busy ? t.working : t.pay}
          </button>
        )}
        <button className="secondary-btn" onClick={() => router.refresh()}>
          {t.refresh}
        </button>
        <button className="secondary-btn" onClick={() => window.print()}>
          {t.print}
        </button>
      </div>
      {error && (
        <p className="error-box" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

export function AccountActions({ locale }: { locale: Lang }) {
  const t = words[locale];
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  async function perform(action: () => Promise<void>) {
    setBusy(true);
    setMessage("");
    try {
      await action();
    } catch (e) {
      setMessage(errorText((e as Error).message, locale));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <form
        className="shop-card"
        onSubmit={(e) => {
          e.preventDefault();
          const form = e.currentTarget;
          const body = Object.fromEntries(new FormData(form));
          void perform(async () => {
            await api("password", "POST", body);
            form.reset();
            setMessage(t.changed);
          });
        }}
      >
        <h2>{t.changePassword}</h2>
        <label className="field">
          {t.current}
          <input
            name="current"
            type="password"
            autoComplete="current-password"
            maxLength={128}
            required
          />
        </label>
        <label className="field">
          {t.newPassword}
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={10}
            maxLength={128}
            required
          />
        </label>
        <button className="primary-btn" disabled={busy}>
          {t.changePassword}
        </button>
        {message && <p role="status">{message}</p>}
      </form>
      <button
        className="secondary-btn w-fit"
        disabled={busy}
        onClick={() =>
          perform(async () => {
            await api("logout", "POST");
            location.assign(location.origin + "/");
          })
        }
      >
        {t.logout}
      </button>
    </>
  );
}
