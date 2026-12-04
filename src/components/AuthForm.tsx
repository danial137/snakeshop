"use client";
import { useState } from "react";
import Link from "next/link";
import { words, api, errorText, type Lang } from "@/lib/shop-text";
export default function AuthForm({
  locale,
  register = false,
}: {
  locale: Lang;
  register?: boolean;
}) {
  const t = words[locale],
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <div className="auth-layout">
      <aside>
        <span className="eyebrow">SNAKESHOP</span>
        <h2>
          {locale === "fa"
            ? "خاطره‌هات، همیشه همراهت."
            : "Your memories. Always with you."}
        </h2>
        <p>{t.studioSub}</p>
        <div className="auth-art">
          <span>
            make
            <br />
            it yours.
          </span>
        </div>
      </aside>
      <form
        className="auth-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setError("");
          const values = Object.fromEntries(new FormData(e.currentTarget));
          try {
            await api(register ? "register" : "login", "POST", values);
            const next =
              new URLSearchParams(location.search).get("next") ||
              "/configure/upload";
            const destination = new URL(next, location.origin);
            location.assign(
              destination.origin === location.origin && next.startsWith("/")
                ? destination.href
                : "/configure/upload",
            );
          } catch (e) {
            setError(errorText((e as Error).message, locale));
            setBusy(false);
          }
        }}
      >
        <h1 className="shop-title">{register ? t.register : t.login}</h1>
        {register && (
          <label className="field">
            {t.name}
            <input
              name="name"
              autoComplete="name"
              minLength={2}
              maxLength={80}
              required
            />
          </label>
        )}
        <label className="field">
          {t.email}
          <input
            name="email"
            type="email"
            autoComplete="email"
            maxLength={254}
            required
            dir="ltr"
          />
        </label>
        <label className="field">
          {t.password}
          <input
            name="password"
            type="password"
            minLength={10}
            maxLength={128}
            autoComplete={register ? "new-password" : "current-password"}
            required
          />
          <small>
            {locale === "fa" ? "حداقل ۱۰ کاراکتر" : "At least 10 characters"}
          </small>
        </label>
        {error && (
          <p className="error-box" role="alert">
            {error}
          </p>
        )}
        <button className="primary-btn" disabled={busy}>
          {busy ? t.working : register ? t.signUp : t.signIn}
        </button>
        <p>
          {register ? t.haveAccount : t.needAccount}{" "}
          <Link className="text-link" href={register ? "/login" : "/register"}>
            {register ? t.signIn : t.signUp}
          </Link>
        </p>
        <Link href="/" className="text-sm text-muted-foreground">
          ← {t.goHome}
        </Link>
      </form>
    </div>
  );
}
